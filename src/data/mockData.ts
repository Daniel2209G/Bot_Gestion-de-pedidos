import { faker } from '@faker-js/faker/locale/es_MX';
import { format, subDays, addDays } from 'date-fns';
import { LogEntry, OC } from '../types';

export const CLIENTES: Record<string, string> = {
  "100001": "3B",
  "100002": "Walmart",
  "100003": "Target",
  "100004": "Bodega Aurrerá"
};

export const CANALES = ["Correo", "Portal 3B", "Retail Link", "ECGrid"];

export const SKUS_VALIDOS = [
  "FRT-001", "FRT-002", "FRT-003", "FRT-004", "FRT-005",
  "FRT-006", "FRT-007", "FRT-008", "FRT-009", "FRT-010"
];

export const PRECIOS_LISTA: Record<string, number> = {
  "FRT-001": 45.50, "FRT-002": 89.00, "FRT-003": 120.00, "FRT-004": 35.75, "FRT-005": 67.20,
  "FRT-006": 200.00, "FRT-007": 15.50, "FRT-008": 95.00, "FRT-009": 55.00, "FRT-010": 180.00
};

export const MOQ_CANAL: Record<string, number> = {
  "Walmart": 12,
  "Retail Link": 12,
  "Portal 3B": 6,
  "3B": 6,
  "Target": 24,
  "ECGrid": 24,
  "Correo": 1
};

export function generarDatosDemo(): LogEntry[] {
  const log: LogEntry[] = [];
  const estados = ["Cargada SAP", "Cargada SAP", "Cargada SAP", "Excepción", "Pendiente"];
  
  for (let i = 0; i < 50; i++) {
    const canal = faker.helpers.arrayElement(CANALES);
    const clienteId = faker.helpers.arrayElement(Object.keys(CLIENTES));
    const clienteNombre = CLIENTES[clienteId];
    const estado = faker.helpers.arrayElement(estados);
    
    const nroOC = `OC-${faker.number.int({ min: 100000, max: 999999 })}`;
    const nroSAP = estado === "Cargada SAP" ? `400${faker.number.int({ min: 100000, max: 999999 })}` : "-";
    
    const diasAtras = faker.number.int({ min: 0, max: 7 });
    const fecha = subDays(new Date(), diasAtras);
    fecha.setHours(faker.number.int({ min: 0, max: 23 }));
    fecha.setMinutes(faker.number.int({ min: 0, max: 59 }));
    
    const duracion = Number(faker.number.float({ min: 1.5, max: 8.5 }).toFixed(1));
    const errores = estado === "Excepción" ? faker.lorem.sentence() : "-";
    
    log.push({
      timestamp: format(fecha, "yyyy-MM-dd HH:mm:ss"),
      canal,
      nroOCCliente: nroOC,
      cliente: clienteNombre,
      nroPedidoSAP: nroSAP,
      estado,
      duracion,
      usuarioSAP: "BOT_RPA_06",
      errores
    });
  }
  
  return log.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export function generarOCDemo(canal: string, cliente: string, numOcs: number): OC[] {
  const ocs: OC[] = [];
  for (let i = 0; i < numOcs; i++) {
    const nroOC = `OC-${faker.number.int({ min: 100000, max: 999999 })}`;
    const numLineas = faker.number.int({ min: 1, max: 5 });
    
    for (let j = 0; j < numLineas; j++) {
      const sku = faker.helpers.arrayElement(SKUS_VALIDOS);
      const precioReal = PRECIOS_LISTA[sku];
      
      // Intentional errors logic
      const isErrorLine = i === 0 && j === 0; // Force first line of first OC to have an error for demo
      const errorType = isErrorLine ? faker.helpers.arrayElement(['precio', 'moq', 'leadtime']) : 'none';

      const precioOC = errorType === 'precio' ? precioReal * 1.1 : precioReal;
      
      const moq = MOQ_CANAL[canal] || 1;
      const cantidad = errorType === 'moq' ? moq - 1 : faker.number.int({ min: 1, max: 5 }) * moq;
      
      const diasEntrega = errorType === 'leadtime' ? 1 : faker.number.int({ min: 8, max: 15 });
      const fechaEntrega = format(addDays(new Date(), diasEntrega), "yyyy-MM-dd");
      
      ocs.push({
        nroOC,
        canal,
        cliente,
        skuInterno: sku,
        skuCliente: `CLI-${faker.number.int({ min: 1000, max: 9999 })}`,
        descripcion: `Producto ${sku}`,
        cantidad,
        uom: 'PZ',
        precioOC: Number(precioOC.toFixed(2)),
        fechaEntrega,
        tipoOrdenSAP: 'ZOR',
        esDobleCarga3B: cliente === '3B',
        estadoFinal: "Pendiente"
      });
    }
  }
  return ocs;
}

export function validarLinea(linea: OC): Partial<OC> {
  const skuOk = SKUS_VALIDOS.includes(linea.skuInterno);
  
  let precioOk = false;
  if (skuOk) {
    const precioLista = PRECIOS_LISTA[linea.skuInterno];
    precioOk = Math.abs(linea.precioOC - precioLista) < 0.01;
  }
  
  const moqRequerido = MOQ_CANAL[linea.canal] || 1;
  const moqOk = linea.cantidad >= moqRequerido;
  
  const hoy = new Date();
  const fechaEntrega = new Date(linea.fechaEntrega);
  const diffTime = Math.abs(fechaEntrega.getTime() - hoy.getTime());
  const diasDiff = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  let ltOk = false;
  if (["Walmart", "3B"].includes(linea.cliente)) {
    ltOk = diasDiff >= 7;
  } else {
    ltOk = diasDiff >= 2;
  }
  
  const estadoFinal = (skuOk && precioOk && moqOk && ltOk) ? "✅ Validado" : "❌ Excepción";
  
  return {
    skuActivo: skuOk,
    precioOK: precioOk,
    moqOK: moqOk,
    leadTimeOK: ltOk,
    estadoFinal
  };
}
