export interface WsEvent {
  event_type: string;
  data: any;
}
export enum estados{'DESCONECTADO', 'CONECTANDO', 'CONECTADO'}
export interface WsContextType{
  lastEvent: WsEvent | null
  estadoWs: estados  
  send: (mensaje: Object)=> void
}
