from io import BytesIO
from PIL import Image
from fastapi import HTTPException, UploadFile, status
from fastapi.datastructures import FormData
from app.core.Cloudinary import delete_image_from_cloud, upload_image_to_cloud

MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB

def _validarArchivo(file_bytes: bytes, mime_type: str):

    try:
        Image.open(BytesIO(file_bytes)).verify()
    except Exception:
        return("imagen_invalida")
            
    if not mime_type:
        return("tipo_de_archivo_indeterminado")
                
    if len(file_bytes) > MAX_FILE_SIZE:
        return("imagen_muy_pesada")

    return "archivo_validado"

def upload_image(file_bytes: bytes, mime_type: str, folder: str) -> dict:

    try:
        Image.open(BytesIO(file_bytes)).verify()
    except Exception:
        raise HTTPException(
            status_code=400,
            detail="El archivo no es una imagen válida."
        )
    
    if not mime_type:
        raise HTTPException(
            status_code=400,
            detail="No se pudo determinar el tipo del archivo."
        )
        
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La imagen es muy pesada. El tamaño máximo permitido es de 5MB."
        )
    
    return upload_image_to_cloud(file_bytes, folder)

def upload_multiple(files: list[UploadFile], folder: str):
    
    validadas = []

    for archivo in files:
        file_bytes = archivo.file.read()
        resultado_validacion = _validarArchivo(file_bytes, archivo.content_type)
        match resultado_validacion:
            case "archivo_validado":
                pass
            case "imagen_invalida":
                raise HTTPException(
                    status_code=400,
                    detail="Una de las imagenes subidas no es valida"
                )
            case "tipo_de_archivo_indeterminado":
                raise HTTPException(
                    status_code=400,
                    detail="No se pudo determinar el tipo de archivo de uno de las imagenes subidas"
                )
            case "imagen_muy_pesada":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Una de las imágenes subidas es muy pesada. El tamaño máximo es de 5MB"
                )

        validadas.append(file_bytes)

    return [
        upload_image_to_cloud(archivo, folder)
        for archivo in validadas
    ]

def delete_image(public_id: str) -> dict:

    if not public_id.strip():
        raise HTTPException(
            status_code=400,
            detail="El public_id es obligatorio."
        )
    
    return delete_image_from_cloud(public_id)     

def delete_multiple(public_ids: list[str]):
    for public_id in public_ids:
        delete_image_from_cloud(public_id)
