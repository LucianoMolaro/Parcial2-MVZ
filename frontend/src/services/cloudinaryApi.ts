import { baseApi } from "./baseApi"

export const subirImagen = async(formData: FormData)=>{
    return baseApi('/cloudinary/upload', {
        method: "POST",
        body: formData
    })
}

export const eliminarImagen = async(publicId: string)=>{
    return baseApi(`/cloudinary/delete/${publicId}`, {
        method: "DELETE"
    })
}

export const subirMultiples = async(formData: FormData)=>{
    return baseApi('/cloudinary/upload/multiple', {
        method: 'POST',
        body: formData
    })
}

export const eliminarMultiples = async(list_publics_ids: string[])=>{
    return baseApi('/cloudinary/delete/multiple', {
        method: 'DELETE',
        body: JSON.stringify(list_publics_ids)
    })
}