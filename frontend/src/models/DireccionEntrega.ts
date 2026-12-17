export interface DireccionEntregaRead{
    id: number
    alias: string
    calle: string
    altura: string 
    ciudad: string
    provincia: string | null
    codigo_postal: string | null
    es_principal: boolean
}



export interface DireccionEntregaCreate{
    alias: string
    calle: string
    altura: string   
    ciudad: string
    provincia: string | null
    codigo_postal: string | null
    es_principal: boolean
}