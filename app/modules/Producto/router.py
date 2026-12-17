from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from app.modules.Producto.model import ProductoFiltros
from app.core.deps import get_current_active_user, get_uow, require_role
from app.core.UnitOfWork import UnitOfWork
from app.core.Cloudinary import upload_image_to_cloud
from app.modules.Producto.schema import ProductoCreate, ProductoDisponibilidadUpdate, ProductoRead
from app.modules.Producto import service as producto_service

router = APIRouter(prefix="/productos", tags=["Productos"])

@router.get("/filtrados", response_model=list[ProductoRead])
def get_filtradas(
    filtros: ProductoFiltros = Depends(),
    uow: UnitOfWork = Depends(get_uow)
):
    return producto_service.get_filtrados(uow, filtros)


@router.get("/{producto_id}", response_model=ProductoRead)
def obtener_producto(
    producto_id: int,
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(get_current_active_user),
):
    return producto_service.get_by_id(uow, producto_id)


@router.post("/crear", response_model=ProductoRead, status_code=status.HTTP_201_CREATED)
async def crear_producto(
    datos: ProductoCreate,
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(require_role(["ADMIN", "STOCK"])),
):
    return await producto_service.create(uow, datos)

@router.get("/registros-cantidad", status_code=status.HTTP_200_OK)
def registros_totales_count(
    uow: UnitOfWork = Depends(get_uow)
) -> int:
    return uow.productos.get_total_registros()


@router.put("/editar/{producto_id}", response_model=ProductoRead)
async def editar_producto(
    producto_id: int,
    datos: ProductoCreate,
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(require_role(["ADMIN", "STOCK"])),
):
    return await producto_service.update(uow, producto_id, datos)


@router.patch("/{producto_id}/disponibilidad", response_model=ProductoRead)
def actualizar_disponibilidad(
    producto_id: int,
    datos: ProductoDisponibilidadUpdate,
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(require_role(["ADMIN", "STOCK"])),
):
    return producto_service.update_disponibilidad(uow, producto_id, datos)

@router.patch("/modificar-estado/{producto_id}", response_model=ProductoRead)
def actualizar_disponibilidad(
    producto_id: int,
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(require_role(["ADMIN", "STOCK"])),
):
    return producto_service.modificar_estado(uow, producto_id)


@router.patch("/{producto_id}/reactivar", response_model=ProductoRead)
async def reactivar_producto(
    producto_id: int,
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(require_role(["ADMIN", "STOCK"])),
):
    return await producto_service.reactivar(uow, producto_id)


@router.post("/{producto_id}/imagen", response_model=ProductoRead)
async def subir_imagen_producto(
    producto_id: int,
    imagen: UploadFile = File(...),
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(require_role(["ADMIN", "STOCK"])),
):
    if not imagen.content_type or not imagen.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="El archivo debe ser una imagen")
    contenido = await imagen.read()
    resultado = upload_image_to_cloud(contenido, "productos")
    return producto_service.update_imagen(uow, producto_id, resultado["url"])


@router.delete("/eliminar/{producto_id}", status_code=204)
def eliminar_producto(
    producto_id: int,
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(require_role(["ADMIN", "STOCK"])),
):
    producto_service.delete(uow, producto_id)