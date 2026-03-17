export interface OC {
  nroOC: string;
  canal: string;
  cliente: string;
  skuInterno: string;
  skuCliente: string;
  descripcion: string;
  cantidad: number;
  uom: string;
  precioOC: number;
  fechaEntrega: string;
  tipoOrdenSAP: string;
  esDobleCarga3B: boolean;
  estadoFinal: string;
  skuActivo?: boolean;
  precioOK?: boolean;
  moqOK?: boolean;
  leadTimeOK?: boolean;
}

export interface LogEntry {
  timestamp: string;
  canal: string;
  nroOCCliente: string;
  cliente: string;
  nroPedidoSAP: string;
  estado: string;
  duracion: number;
  usuarioSAP: string;
  errores: string;
}

export interface SAPResult {
  nroOCCliente: string;
  cliente: string;
  pedidoSAP: string;
  tipo: string;
}
