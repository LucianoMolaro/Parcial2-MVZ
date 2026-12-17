from fastapi import APIRouter, Body, Depends, Form, UploadFile, File, status
from app.core.deps import require_role
from app.modules.Cloudinary.schema import UploadRead
from app.modules.Cloudinary import service as cloudinary_service

router = APIRouter(prefix="/cloudinary", tags=["Cloudinary"])

@router.post("/upload", response_model=UploadRead, status_code=status.HTTP_201_CREATED)
def subir_imagen(
    file: UploadFile = File(...),
    folder: str = Form(...),
    # _ = Depends(require_role["ADMIN"]),
):    
    return cloudinary_service.upload_image(file.file.read(), file.content_type, folder)

@router.post("/upload/multiple", response_model=list[UploadRead], status_code=status.HTTP_201_CREATED)
def subir_imagenes_multiples(
    files: list[UploadFile] = File(...),
    folder: str = Form(...),
    # _ = Depends(require_role["ADMIN"]),
):    
    return cloudinary_service.upload_multiple(files, folder)

@router.delete("/delete/single/{public_id:path}", status_code=status.HTTP_200_OK)
def borrar_imagen(public_id: str):
    cloudinary_service.delete_image(public_id)
    return {"ok": True, "detail": "Imagen eliminada correctamente."}


@router.delete("/delete/multiple")
def borrar_imagenes_multiples(public_ids: list[str] = Body(...)):
    cloudinary_service.delete_multiple(public_ids)
    return {"ok": True, "detail": "Imagenes eliminadas correctamente."}




