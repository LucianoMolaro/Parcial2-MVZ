export interface ApiFiltros{
    busqueda?: string
    pagina?: number
    habilitado?: string
    ordenFecha?: tipoOrden
}

export enum tipoOrden {
    antiguos = "ASC", 
    recientes = "DESC"
}