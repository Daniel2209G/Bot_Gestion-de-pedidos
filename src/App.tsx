import React, { useState, useEffect } from 'react';
import { 
  BarChart3, Download, CheckSquare, MonitorPlay, 
  Mail, FileText, Menu, X, RefreshCw, Upload, Play, AlertTriangle, FileSpreadsheet
} from 'lucide-react';
import { OC, LogEntry, SAPResult } from './types';
import { generarDatosDemo, generarOCDemo, validarLinea } from './data/mockData';
import { format, subDays, addDays } from 'date-fns';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line
} from 'recharts';

const COLORS = ['#1F3864', '#2E75B6', '#D6E4F0', '#F4B942'];
const STATUS_COLORS: Record<string, string> = {
  "Cargada SAP": "#2E7D32",
  "Excepción": "#C00000",
  "Pendiente": "#F4B942"
};

export default function App() {
  const [paginaActual, setPaginaActual] = useState("Dashboard Principal");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  
  // State
  const [ocCargadas, setOcCargadas] = useState<OC[]>([]);
  const [ocValidadas, setOcValidadas] = useState<OC[]>([]);
  const [ocEnSap, setOcEnSap] = useState<SAPResult[]>([]);
  const [sapConectado, setSapConectado] = useState(false);
  const [logTransacciones, setLogTransacciones] = useState<LogEntry[]>([]);
  
  useEffect(() => {
    setLogTransacciones(generarDatosDemo());
  }, []);

  const paginas = [
    { id: "Dashboard Principal", icon: BarChart3, label: "Dashboard Principal" },
    { id: "Carga de OC", icon: Download, label: "Recepción de OC por Canal" },
    { id: "Excel Homologado", icon: FileSpreadsheet, label: "Excel Homologado" },
    { id: "Motor de Validación", icon: CheckSquare, label: "Motor de Validación" },
    { id: "SAP GUI Scripting", icon: MonitorPlay, label: "SAP GUI Scripting" },
    { id: "Notificación a Embarques", icon: Mail, label: "Notificación a Embarques" },
    { id: "Log de Auditoría", icon: FileText, label: "Log de Auditoría" }
  ];

  const renderPage = () => {
    switch (paginaActual) {
      case "Dashboard Principal": return <Dashboard log={logTransacciones} onRefresh={() => setLogTransacciones(generarDatosDemo())} />;
      case "Carga de OC": return <CargaOC ocCargadas={ocCargadas} setOcCargadas={setOcCargadas} goToExcel={() => setPaginaActual("Excel Homologado")} />;
      case "Excel Homologado": return <ExcelHomologado ocCargadas={ocCargadas} goToValidacion={() => setPaginaActual("Motor de Validación")} />;
      case "Motor de Validación": return <Validacion ocCargadas={ocCargadas} ocValidadas={ocValidadas} setOcValidadas={setOcValidadas} goToSAP={() => setPaginaActual("SAP GUI Scripting")} />;
      case "SAP GUI Scripting": return <SAPGUI ocValidadas={ocValidadas} sapConectado={sapConectado} setSapConectado={setSapConectado} ocEnSap={ocEnSap} setOcEnSap={setOcEnSap} />;
      case "Notificación a Embarques": return <Notificacion ocEnSap={ocEnSap} />;
      case "Log de Auditoría": return <LogAuditoria log={logTransacciones} />;
      default: return <Dashboard log={logTransacciones} onRefresh={() => setLogTransacciones(generarDatosDemo())} />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 font-sans">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-0'} transition-all duration-300 bg-[#1F3864] text-white overflow-hidden flex flex-col`}>
        <div className="p-4 border-b border-[#2E75B6] flex items-center justify-between">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <span>🤖</span> Bot #6
          </h2>
        </div>
        <div className="p-4 text-sm text-gray-300">Facturación y Pedidos</div>
        
        <nav className="flex-1 px-2 py-4 space-y-1">
          {paginas.map((pag) => {
            const Icon = pag.icon;
            const active = paginaActual === pag.id;
            return (
              <button
                key={pag.id}
                onClick={() => setPaginaActual(pag.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
                  active ? 'bg-[#2E75B6] text-white' : 'text-gray-300 hover:bg-[#2E75B6]/50 hover:text-white'
                }`}
              >
                <Icon size={18} />
                <span className="text-sm font-medium">{pag.label}</span>
              </button>
            );
          })}
        </nav>
        
        <div className="p-4 border-t border-[#2E75B6] text-xs text-gray-400">
          <p>Versión: v1.0</p>
          <p className="flex items-center gap-1 mt-1"><span className="w-2 h-2 rounded-full bg-green-500"></span> Operativo</p>
          <p className="mt-2">CoE Automatización Fortalab</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white shadow-sm border-b px-4 py-3 flex items-center">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-1 rounded-md hover:bg-gray-100 text-gray-600">
            <Menu size={20} />
          </button>
          <h1 className="ml-4 text-xl font-semibold text-[#1F3864]">{paginaActual}</h1>
        </header>
        <main className="flex-1 overflow-auto p-6">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}

// --- PAGES ---

function Dashboard({ log, onRefresh }: { log: LogEntry[], onRefresh: () => void }) {
  const hoyStr = format(new Date(), "yyyy-MM-dd");
  const dfHoy = log.filter(l => l.timestamp.startsWith(hoyStr));
  
  const ocRecibidas = dfHoy.length > 0 ? dfHoy.length : 145;
  const ocSap = dfHoy.length > 0 ? dfHoy.filter(l => l.estado === "Cargada SAP").length : Math.floor(ocRecibidas * 0.85);
  const ocExcepcion = dfHoy.length > 0 ? dfHoy.filter(l => l.estado === "Excepción").length : Math.floor(ocRecibidas * 0.10);
  const tiempoPromedio = log.length > 0 ? (log.reduce((acc, l) => acc + l.duracion, 0) / log.length).toFixed(1) : "0.0";
  const pctAuto = ocRecibidas > 0 ? ((ocSap / ocRecibidas) * 100).toFixed(1) : "0.0";

  // Chart Data
  const canalCount = log.reduce((acc, l) => { acc[l.canal] = (acc[l.canal] || 0) + 1; return acc; }, {} as Record<string, number>);
  const canalData = Object.entries(canalCount).map(([name, value]) => ({ name, value }));

  const estadoCount = log.reduce((acc, l) => { acc[l.estado] = (acc[l.estado] || 0) + 1; return acc; }, {} as Record<string, number>);
  const estadoData = Object.entries(estadoCount).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button onClick={onRefresh} className="flex items-center gap-2 bg-[#2E75B6] hover:bg-[#1F3864] text-white px-4 py-2 rounded-md transition-colors">
          <RefreshCw size={16} /> Actualizar Dashboard
        </button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <MetricCard title="OC Recibidas Hoy" value={ocRecibidas} trend="+12%" />
        <MetricCard title="Cargadas en SAP" value={ocSap} trend="+15%" />
        <MetricCard title="Excepciones" value={ocExcepcion} trend="-2%" reverseTrend />
        <MetricCard title="Tiempo Promedio" value={`${tiempoPromedio}s`} trend="-0.5s" reverseTrend />
        <MetricCard title="% Automatización" value={`${pctAuto}%`} trend="+2.1%" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-4 rounded-lg shadow border border-gray-100">
          <h3 className="text-lg font-medium text-[#1F3864] mb-4 border-b pb-2">Volumen por Canal</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={canalData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#2E75B6" radius={[4, 4, 0, 0]}>
                  {canalData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-lg shadow border border-gray-100">
          <h3 className="text-lg font-medium text-[#1F3864] mb-4 border-b pb-2">Distribución de Estados</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={estadoData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                  {estadoData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.name] || '#ccc'} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-lg shadow border border-gray-100">
        <h3 className="text-lg font-medium text-[#1F3864] mb-4 border-b pb-2">Últimas Órdenes Procesadas</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Timestamp</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Canal</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">N° OC</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Cliente</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Estado</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">SAP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {log.slice(0, 10).map((l, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td className="px-4 py-2 text-gray-600">{l.timestamp}</td>
                  <td className="px-4 py-2">{l.canal}</td>
                  <td className="px-4 py-2 font-medium">{l.nroOCCliente}</td>
                  <td className="px-4 py-2">{l.cliente}</td>
                  <td className="px-4 py-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      l.estado === 'Cargada SAP' ? 'bg-green-100 text-green-800' : 
                      l.estado === 'Excepción' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {l.estado}
                    </span>
                  </td>
                  <td className="px-4 py-2 font-mono text-xs">{l.nroPedidoSAP}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, trend, reverseTrend = false }: { title: string, value: string | number, trend: string, reverseTrend?: boolean }) {
  const isPositive = trend.startsWith('+');
  const good = reverseTrend ? !isPositive : isPositive;
  return (
    <div className="bg-white p-4 rounded-lg shadow border border-gray-100 border-l-4 border-l-[#2E75B6]">
      <div className="text-sm text-gray-500 mb-1">{title}</div>
      <div className="text-2xl font-bold text-gray-900">{value}</div>
      <div className={`text-xs mt-2 font-medium ${good ? 'text-green-600' : 'text-red-600'}`}>
        {trend} vs ayer
      </div>
    </div>
  );
}

function CargaOC({ ocCargadas, setOcCargadas, goToExcel }: { ocCargadas: OC[], setOcCargadas: (ocs: OC[]) => void, goToExcel: () => void }) {
  const [activeTab, setActiveTab] = useState("Correo");
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [progress, setProgress] = useState(0);

  const handleSimulate = async (canal: string, cliente: string, count: number) => {
    setLoading(true);
    setProgress(10);
    setStatusMsg(`Conectando a ${canal}...`);
    await new Promise(r => setTimeout(r, 800));
    setProgress(40);
    setStatusMsg(`Descargando datos...`);
    await new Promise(r => setTimeout(r, 800));
    setProgress(70);
    setStatusMsg(`Procesando ${count} órdenes...`);
    await new Promise(r => setTimeout(r, 500));
    setProgress(100);
    
    const nuevas = generarOCDemo(canal, cliente, count);
    setOcCargadas([...ocCargadas, ...nuevas]);
    setLoading(false);
    setStatusMsg("");
    setProgress(0);
  };

  return (
    <div className="space-y-6">
      <div className="flex border-b border-gray-200">
        {["Correo", "Portal 3B", "Retail Link", "ECGrid"].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 border-b-2 font-medium text-sm transition-colors ${
              activeTab === tab ? 'border-[#2E75B6] text-[#2E75B6]' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {tab === "Correo" ? "📧 Correo PDF" : tab === "Portal 3B" ? "🏢 Portal 3B" : tab === "Retail Link" ? "🛒 Retail Link (Walmart)" : "🎯 ECGrid (Target)"}
          </button>
        ))}
      </div>

      <div className="bg-white p-6 rounded-lg shadow border border-gray-100 min-h-[300px]">
        {activeTab === "Correo" && (
          <div className="space-y-6">
            <div className="bg-[#FFF3CD] border-l-4 border-[#F4B942] p-4 rounded-r-md">
              <h4 className="font-bold text-[#8A6D3B] mb-2">ASÍ ES HOY (manual)</h4>
              <p className="text-sm text-[#8A6D3B]">
                El usuario recibe el PDF adjunto → lee manualmente → transcribe a Excel → 
                hace match de SKU del cliente contra SKU interno → carga en SAP.
              </p>
            </div>
            
            <div className="bg-[#E8F5E9] border-l-4 border-[#2E7D32] p-4 rounded-r-md">
              <h4 className="font-bold text-[#3C763D] mb-4">EL BOT LO HACE ASÍ (automático)</h4>
              <div className="border-2 border-dashed border-green-300 bg-white rounded-lg p-8 text-center hover:bg-green-50 transition-colors">
                <Upload className="mx-auto h-12 w-12 text-green-500" />
                <p className="mt-2 text-sm text-gray-600">Arrastra un archivo PDF o haz clic para seleccionar</p>
                <button 
                  onClick={() => handleSimulate("Correo", "Cliente Varios", 1)}
                  disabled={loading}
                  className="mt-4 bg-[#2E7D32] text-white px-4 py-2 rounded-md hover:bg-green-800 disabled:opacity-50"
                >
                  {loading ? 'Procesando OCR...' : 'Simular Subida y OCR'}
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === "Portal 3B" && (
          <div className="space-y-6">
            <div className="bg-[#FFF3CD] border-l-4 border-[#F4B942] p-4 rounded-r-md">
              <h4 className="font-bold text-[#8A6D3B] mb-2">ASÍ ES HOY (manual)</h4>
              <p className="text-sm text-[#8A6D3B]">
                Usuario accede al portal IT interno → filtra por fecha → descarga Excel → aplica MACRO de Daniel → 
                carga en SAP DOS VECES (Fortalap→Prosen Logística y Prosen→3B con mismo N° OC).
              </p>
            </div>

            <div className="bg-[#E8F5E9] border-l-4 border-[#2E7D32] p-4 rounded-r-md">
              <h4 className="font-bold text-[#3C763D] mb-4">EL BOT LO HACE ASÍ (automático)</h4>
              <div className="bg-white p-4 rounded-md border border-green-200">
                <div className="flex gap-4 items-end mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Inicio</label>
                    <input type="date" className="border border-gray-300 rounded-md px-3 py-2" defaultValue={format(subDays(new Date(), 1), 'yyyy-MM-dd')} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Fin</label>
                    <input type="date" className="border border-gray-300 rounded-md px-3 py-2" defaultValue={format(new Date(), 'yyyy-MM-dd')} />
                  </div>
                  <button 
                    onClick={() => handleSimulate("Portal 3B", "3B", 6)}
                    disabled={loading}
                    className="bg-[#2E7D32] text-white px-4 py-2 rounded-md hover:bg-green-800 disabled:opacity-50 flex items-center gap-2"
                  >
                    🤖 Conectar Portal 3B y Descargar OC
                  </button>
                </div>
                <div className="bg-blue-50 text-blue-800 p-3 rounded-md text-sm flex items-start gap-2 border border-blue-200">
                  <span className="text-lg">⚠️</span>
                  <p><strong>DOBLE CARGA INTERCOMPAÑÍA:</strong> Cada OC de 3B se cargará DOS VECES en SAP:<br/>
                  → Carga 1: Fortalap → Prosen Logística<br/>
                  → Carga 2: Prosen Logística → 3B</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "Retail Link" && (
          <div className="space-y-6">
            <div className="bg-[#F2DEDE] border-l-4 border-[#C00000] p-4 rounded-r-md">
              <h4 className="font-bold text-[#A94442] mb-2">ASÍ ES HOY — EL DOLOR</h4>
              <p className="text-sm text-[#A94442]">
                ❌ Proceso actual: Hasta 1,020 OC/día a 3-4 min cada una = hasta 68 hrs/día<br/>
                • Login en retaillink2.wal-mart.com (licencia por persona)<br/>
                • Sesiones que expiran frecuentemente (3-4 reintentos necesarios)<br/>
                • NO hay export limpio: el equipo hace COPY/PASTE manual al Excel consolidado<br/>
                • Excel tiene múltiples hojas: CONSOLIDADO, GLD, TABLER, EMBARQUES, RED...
              </p>
            </div>

            <div className="bg-[#E8F5E9] border-l-4 border-[#2E7D32] p-4 rounded-r-md">
              <h4 className="font-bold text-[#3C763D] mb-4">EL BOT LO HACE ASÍ (automático)</h4>
              <div className="bg-white p-6 rounded-md border border-green-200 text-center">
                <button 
                  onClick={() => handleSimulate("Retail Link", "Walmart", 10)}
                  disabled={loading}
                  className="bg-[#2E7D32] text-white px-6 py-3 rounded-md hover:bg-green-800 disabled:opacity-50 inline-flex items-center gap-2 text-lg font-medium"
                >
                  🤖 Conectar Retail Link
                </button>
                {loading && (
                  <div className="mt-4 text-sm text-gray-600 animate-pulse">
                    <p>🌐 Abriendo retaillink2.wal-mart.com...</p>
                    <p className="text-yellow-600">⚠️ Sesión expirada — reintentando...</p>
                    <p>✅ Login exitoso en Retail Link</p>
                    <p>⬇️ Extrayendo órdenes de compra...</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "ECGrid" && (
          <div className="space-y-6">
            <div className="bg-[#FFF3CD] border-l-4 border-[#F4B942] p-4 rounded-r-md">
              <h4 className="font-bold text-[#8A6D3B] mb-2">ASÍ ES HOY (manual)</h4>
              <p className="text-sm text-[#8A6D3B]">
                Portal EDI Springs conectado — pero integración SAP desactivada (costo adicional). 
                El equipo descarga manualmente y carga en SAP.
              </p>
            </div>

            <div className="bg-[#E8F5E9] border-l-4 border-[#2E7D32] p-4 rounded-r-md">
              <h4 className="font-bold text-[#3C763D] mb-4">EL BOT LO HACE ASÍ (automático)</h4>
              <div className="bg-white p-4 rounded-md border border-green-200">
                <button 
                  onClick={() => handleSimulate("ECGrid", "Target", 5)}
                  disabled={loading}
                  className="bg-[#2E7D32] text-white px-4 py-2 rounded-md hover:bg-green-800 disabled:opacity-50 flex items-center gap-2 mb-4"
                >
                  🤖 Conectar ECGrid (Target)
                </button>
                <div className="bg-blue-50 text-blue-800 p-3 rounded-md text-sm">
                  <span className="text-lg mr-2">ℹ️</span>
                  EDI activo solo para visualización. El bot navega y extrae los datos directamente — sin costo adicional de integración SAP.
                </div>
              </div>
            </div>
          </div>
        )}

        {loading && (
          <div className="mt-6 p-4 bg-gray-50 rounded-md border border-gray-200">
            <div className="flex justify-between text-sm mb-1">
              <span className="font-medium text-[#1F3864]">{statusMsg}</span>
              <span className="text-gray-500">{progress}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2.5">
              <div className="bg-[#2E75B6] h-2.5 rounded-full transition-all duration-300" style={{ width: `${progress}%` }}></div>
            </div>
          </div>
        )}

        {ocCargadas.length > 0 && (
          <div className="mt-8">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-[#1F3864]">Órdenes Extraídas ({ocCargadas.length} líneas)</h3>
              <button 
                onClick={goToExcel}
                className="bg-[#1F3864] text-white px-4 py-2 rounded-md hover:bg-blue-900 flex items-center gap-2"
              >
                📋 Enviar a Excel Homologado <Play size={16} />
              </button>
            </div>
            <div className="overflow-x-auto border border-gray-200 rounded-lg">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-[#D6E4F0]">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-[#1F3864]">N° OC</th>
                    <th className="px-4 py-3 text-left font-semibold text-[#1F3864]">Canal</th>
                    <th className="px-4 py-3 text-left font-semibold text-[#1F3864]">Cliente</th>
                    <th className="px-4 py-3 text-left font-semibold text-[#1F3864]">SKU Cliente</th>
                    <th className="px-4 py-3 text-left font-semibold text-[#1F3864]">SKU SAP</th>
                    <th className="px-4 py-3 text-right font-semibold text-[#1F3864]">Cant</th>
                    <th className="px-4 py-3 text-left font-semibold text-[#1F3864]">Entrega</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {ocCargadas.slice(0, 10).map((oc, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-4 py-2 font-medium">{oc.nroOC}</td>
                      <td className="px-4 py-2">{oc.canal}</td>
                      <td className="px-4 py-2">{oc.cliente}</td>
                      <td className="px-4 py-2 font-mono text-xs">{oc.skuCliente}</td>
                      <td className="px-4 py-2 font-mono text-xs">{oc.skuInterno}</td>
                      <td className="px-4 py-2 text-right">{oc.cantidad}</td>
                      <td className="px-4 py-2">{oc.fechaEntrega}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {ocCargadas.length > 10 && (
                <div className="p-2 text-center text-sm text-gray-500 bg-gray-50 border-t">
                  Mostrando 10 de {ocCargadas.length} líneas
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ExcelHomologado({ ocCargadas, goToValidacion }: { ocCargadas: OC[], goToValidacion: () => void }) {
  if (ocCargadas.length === 0) {
    return (
      <div className="bg-white p-12 rounded-lg shadow text-center">
        <FileSpreadsheet className="mx-auto h-16 w-16 text-gray-300 mb-4" />
        <h3 className="text-xl font-medium text-gray-900 mb-2">No hay datos para homologar</h3>
        <p className="text-gray-500">Primero debes extraer órdenes de compra en la página de Recepción de OC.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg shadow border border-gray-100">
        <div className="flex items-center justify-center gap-4 mb-6">
          <div className="bg-gray-100 px-4 py-2 rounded-md text-sm font-medium text-gray-600">Fuente (PDF/Portal)</div>
          <div className="text-[#2E75B6] font-bold">→</div>
          <div className="bg-[#D6E4F0] border-2 border-[#2E75B6] px-6 py-3 rounded-md text-base font-bold text-[#1F3864] shadow-sm">EXCEL HOMOLOGADO</div>
          <div className="text-[#2E75B6] font-bold">→</div>
          <div className="bg-gray-100 px-4 py-2 rounded-md text-sm font-medium text-gray-600">SAP VA01</div>
        </div>
        <p className="text-center text-sm text-gray-500 mb-6">
          El bot elimina el paso manual de consolidación. Todas las fuentes se transforman a este formato estándar antes de ir a SAP.
        </p>

        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-[#1F3864]">Formato Estándar ({ocCargadas.length} líneas listas)</h3>
          <button 
            onClick={goToValidacion}
            className="bg-[#2E7D32] text-white px-4 py-2 rounded-md hover:bg-green-800 font-medium flex items-center gap-2"
          >
            ▶️ Continuar a Validación
          </button>
        </div>

        <div className="overflow-x-auto border border-gray-200 rounded-lg mb-8">
          <table className="min-w-full divide-y divide-gray-200 text-sm whitespace-nowrap">
            <thead className="bg-[#D6E4F0]">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-[#1F3864]">canal_origen</th>
                <th className="px-4 py-3 text-left font-semibold text-[#1F3864]">nro_oc_cliente</th>
                <th className="px-4 py-3 text-left font-semibold text-[#1F3864]">cliente_sap</th>
                <th className="px-4 py-3 text-left font-semibold text-[#1F3864]">sku_cliente</th>
                <th className="px-4 py-3 text-left font-semibold text-[#1F3864]">sku_interno</th>
                <th className="px-4 py-3 text-left font-semibold text-[#1F3864]">descripcion</th>
                <th className="px-4 py-3 text-right font-semibold text-[#1F3864]">cantidad</th>
                <th className="px-4 py-3 text-left font-semibold text-[#1F3864]">uom</th>
                <th className="px-4 py-3 text-right font-semibold text-[#1F3864]">precio_oc</th>
                <th className="px-4 py-3 text-left font-semibold text-[#1F3864]">fecha_entrega</th>
                <th className="px-4 py-3 text-left font-semibold text-[#1F3864]">tipo_orden_sap</th>
                <th className="px-4 py-3 text-left font-semibold text-[#1F3864]">es_doble_carga_3b</th>
                <th className="px-4 py-3 text-left font-semibold text-[#1F3864]">estado</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {ocCargadas.slice(0, 15).map((oc, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td className="px-4 py-2">{oc.canal}</td>
                  <td className="px-4 py-2 font-medium">{oc.nroOC}</td>
                  <td className="px-4 py-2">{oc.cliente}</td>
                  <td className="px-4 py-2 font-mono text-xs text-gray-500">{oc.skuCliente}</td>
                  <td className="px-4 py-2 font-mono text-xs font-bold text-[#1F3864]">{oc.skuInterno}</td>
                  <td className="px-4 py-2 truncate max-w-[150px]">{oc.descripcion}</td>
                  <td className="px-4 py-2 text-right font-medium">{oc.cantidad}</td>
                  <td className="px-4 py-2">{oc.uom}</td>
                  <td className="px-4 py-2 text-right">${oc.precioOC.toFixed(2)}</td>
                  <td className="px-4 py-2">{oc.fechaEntrega}</td>
                  <td className="px-4 py-2">{oc.tipoOrdenSAP}</td>
                  <td className="px-4 py-2 text-center">{oc.esDobleCarga3B ? '✅' : '❌'}</td>
                  <td className="px-4 py-2">
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                      {oc.estadoFinal}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {ocCargadas.length > 15 && (
            <div className="p-2 text-center text-sm text-gray-500 bg-gray-50 border-t">
              Mostrando 15 de {ocCargadas.length} líneas
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
            <h4 className="font-medium text-[#1F3864] mb-3 flex items-center gap-2"><RefreshCw size={16} /> Crossreference SKU</h4>
            <p className="text-xs text-gray-500 mb-3">Esta tabla permite al bot traducir el código del cliente al SKU interno de SAP.</p>
            <table className="min-w-full text-xs bg-white border border-gray-200">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-2 py-1 text-left border-b">SKU Cliente</th>
                  <th className="px-2 py-1 text-left border-b">SKU Interno SAP</th>
                  <th className="px-2 py-1 text-left border-b">Cliente</th>
                  <th className="px-2 py-1 text-center border-b">Activo</th>
                </tr>
              </thead>
              <tbody>
                <tr><td className="px-2 py-1 border-b">WM-8901</td><td className="px-2 py-1 border-b font-mono">FRT-001</td><td className="px-2 py-1 border-b">Walmart</td><td className="px-2 py-1 border-b text-center">✅</td></tr>
                <tr><td className="px-2 py-1 border-b">3B-4512</td><td className="px-2 py-1 border-b font-mono">FRT-002</td><td className="px-2 py-1 border-b">3B</td><td className="px-2 py-1 border-b text-center">✅</td></tr>
                <tr><td className="px-2 py-1 border-b">TGT-2234</td><td className="px-2 py-1 border-b font-mono">FRT-003</td><td className="px-2 py-1 border-b">Target</td><td className="px-2 py-1 border-b text-center">✅</td></tr>
                <tr><td className="px-2 py-1 border-b">WM-4523</td><td className="px-2 py-1 border-b font-mono">FRT-004</td><td className="px-2 py-1 border-b">Walmart</td><td className="px-2 py-1 border-b text-center">✅</td></tr>
                <tr><td className="px-2 py-1 border-b">BRENT-SKU-A</td><td className="px-2 py-1 border-b font-mono">FRT-009</td><td className="px-2 py-1 border-b">MTO</td><td className="px-2 py-1 border-b text-center">✅</td></tr>
              </tbody>
            </table>
          </div>

          <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
            <h4 className="font-medium text-[#1F3864] mb-3">Comparativa de Formatos</h4>
            <div className="flex gap-4">
              <div className="flex-1">
                <div className="text-xs font-bold text-gray-500 mb-1">📄 Original (ej. Walmart)</div>
                <div className="bg-white border border-gray-200 p-2 rounded text-[10px] font-mono text-gray-600">
                  Item | GTIN/UPC | Supplier Stock | Color | Size | Qty Ordered
                </div>
              </div>
              <div className="flex-1">
                <div className="text-xs font-bold text-green-600 mb-1">✅ Homologado</div>
                <div className="bg-green-50 border border-green-200 p-2 rounded text-[10px] font-mono text-green-800">
                  sku_cliente | sku_interno | cantidad | uom | precio_oc
                </div>
              </div>
            </div>
            <p className="text-xs text-green-700 mt-4 font-medium">Un solo formato → un solo proceso → SAP sin errores</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Validacion({ ocCargadas, ocValidadas, setOcValidadas, goToSAP }: { ocCargadas: OC[], ocValidadas: OC[], setOcValidadas: (ocs: OC[]) => void, goToSAP: () => void }) {
  const [validando, setValidando] = useState(false);
  const [progreso, setProgreso] = useState(0);

  const ejecutarValidacion = async () => {
    setValidando(true);
    setProgreso(0);
    const resultados: OC[] = [];
    
    for (let i = 0; i < ocCargadas.length; i++) {
      await new Promise(r => setTimeout(r, 50)); // Simular tiempo
      const res = validarLinea(ocCargadas[i]);
      resultados.push({ ...ocCargadas[i], ...res });
      setProgreso(Math.round(((i + 1) / ocCargadas.length) * 100));
    }
    
    setOcValidadas(resultados);
    setValidando(false);
  };

  if (ocCargadas.length === 0) {
    return (
      <div className="bg-yellow-50 p-6 rounded-lg border border-yellow-200 text-center">
        <AlertTriangle className="mx-auto h-12 w-12 text-yellow-500 mb-3" />
        <h3 className="text-lg font-medium text-yellow-800">No hay OC cargadas</h3>
        <p className="text-yellow-700 mt-1">Ve a la página 'Carga de OC' primero para extraer datos.</p>
      </div>
    );
  }

  const okCount = ocValidadas.filter(o => o.estadoFinal === "✅ Validado").length;
  const errCount = ocValidadas.filter(o => o.estadoFinal === "❌ Excepción").length;
  const excepciones = ocValidadas.filter(o => o.estadoFinal === "❌ Excepción");
  const valorRiesgo = excepciones.reduce((acc, o) => acc + (o.cantidad * o.precioOC), 0);

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg shadow border border-gray-100">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-[#1F3864]">Motor de Reglas de Negocio</h3>
          <button 
            onClick={ejecutarValidacion}
            disabled={validando}
            className="bg-[#2E75B6] text-white px-4 py-2 rounded-md hover:bg-[#1F3864] disabled:opacity-50 flex items-center gap-2"
          >
            {validando ? <RefreshCw className="animate-spin" size={16} /> : <Play size={16} />}
            {validando ? 'Validando...' : '▶️ Ejecutar Validaciones'}
          </button>
        </div>
        
        {validando && (
          <div className="mb-6">
            <div className="flex justify-between text-sm text-gray-600 mb-1">
              <span>Validando líneas...</span>
              <span>{progreso}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2.5">
              <div className="bg-[#2E75B6] h-2.5 rounded-full transition-all duration-200" style={{ width: `${progreso}%` }}></div>
            </div>
          </div>
        )}

        {ocValidadas.length > 0 && !validando && (
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-green-50 border border-green-200 p-4 rounded-md flex items-center gap-3">
              <div className="bg-green-100 p-2 rounded-full text-green-600"><CheckSquare size={24} /></div>
              <div>
                <div className="text-2xl font-bold text-green-700">{okCount}</div>
                <div className="text-sm text-green-600">Líneas listas para SAP</div>
              </div>
            </div>
            <div className="bg-red-50 border border-red-200 p-4 rounded-md flex items-center gap-3">
              <div className="bg-red-100 p-2 rounded-full text-red-600"><AlertTriangle size={24} /></div>
              <div>
                <div className="text-2xl font-bold text-red-700">{errCount}</div>
                <div className="text-sm text-red-600">Líneas con excepciones</div>
              </div>
            </div>
          </div>
        )}

        {ocValidadas.length > 0 && !validando && okCount > 0 && (
          <div className="flex justify-end mb-6">
            <button
              onClick={goToSAP}
              className="bg-green-600 text-white px-6 py-3 rounded-md hover:bg-green-700 flex items-center gap-2 font-medium shadow-sm"
            >
              Continuar a Carga en SAP ➡️
            </button>
          </div>
        )}

        <div className="overflow-x-auto max-h-96 border border-gray-200 rounded-md">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="px-3 py-2 text-left font-medium text-gray-500">N° OC</th>
                <th className="px-3 py-2 text-left font-medium text-gray-500">SKU</th>
                <th className="px-3 py-2 text-right font-medium text-gray-500">Cant</th>
                <th className="px-3 py-2 text-right font-medium text-gray-500">Precio</th>
                <th className="px-3 py-2 text-center font-medium text-gray-500">Activo</th>
                <th className="px-3 py-2 text-center font-medium text-gray-500">Precio OK</th>
                <th className="px-3 py-2 text-center font-medium text-gray-500">MOQ OK</th>
                <th className="px-3 py-2 text-center font-medium text-gray-500">LT OK</th>
                <th className="px-3 py-2 text-left font-medium text-gray-500">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {(ocValidadas.length > 0 ? ocValidadas : ocCargadas).map((oc, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td className="px-3 py-2 font-medium">{oc.nroOC}</td>
                  <td className="px-3 py-2">{oc.skuInterno}</td>
                  <td className="px-3 py-2 text-right">{oc.cantidad}</td>
                  <td className="px-3 py-2 text-right">${oc.precioOC.toFixed(2)}</td>
                  <td className="px-3 py-2 text-center">{oc.skuActivo === undefined ? '-' : oc.skuActivo ? '✅' : '❌'}</td>
                  <td className="px-3 py-2 text-center">{oc.precioOK === undefined ? '-' : oc.precioOK ? '✅' : '❌'}</td>
                  <td className="px-3 py-2 text-center">{oc.moqOK === undefined ? '-' : oc.moqOK ? '✅' : '❌'}</td>
                  <td className="px-3 py-2 text-center">{oc.leadTimeOK === undefined ? '-' : oc.leadTimeOK ? '✅' : '❌'}</td>
                  <td className="px-3 py-2 font-medium">
                    {oc.estadoFinal === 'Pendiente' ? <span className="text-gray-500">Pendiente</span> :
                     oc.estadoFinal === '✅ Validado' ? <span className="text-green-600">✅ Validado</span> :
                     <span className="text-red-600">❌ Excepción</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {errCount > 0 && (
        <div className="bg-white p-6 rounded-lg shadow border border-red-200">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium text-red-700 flex items-center gap-2">
              <AlertTriangle size={20} /> Panel de Excepciones
            </h3>
            <button className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 text-sm font-medium">
              📤 Enviar Reporte a Ventas
            </button>
          </div>
          <p className="text-sm text-gray-600 mb-4">
            Valor económico retenido por excepciones: <strong className="text-red-600 text-lg">${valorRiesgo.toLocaleString('es-MX', {minimumFractionDigits: 2})} MXN</strong>
          </p>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-red-200 text-sm">
              <thead className="bg-red-50">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-red-800">N° OC</th>
                  <th className="px-3 py-2 text-left font-medium text-red-800">Cliente</th>
                  <th className="px-3 py-2 text-left font-medium text-red-800">SKU</th>
                  <th className="px-3 py-2 text-left font-medium text-red-800">Motivo(s)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-red-100 bg-white">
                {excepciones.map((oc, i) => {
                  const motivos = [];
                  if (!oc.skuActivo) motivos.push("SKU Inactivo");
                  if (!oc.precioOK) motivos.push("Discrepancia Precio");
                  if (!oc.moqOK) motivos.push("No cumple MOQ");
                  if (!oc.leadTimeOK) motivos.push("Lead Time insuficiente");
                  
                  return (
                    <tr key={i}>
                      <td className="px-3 py-2 font-medium">{oc.nroOC}</td>
                      <td className="px-3 py-2">{oc.cliente}</td>
                      <td className="px-3 py-2">{oc.skuInterno}</td>
                      <td className="px-3 py-2 text-red-600">{motivos.join(", ")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function SAPGUI({ ocValidadas, sapConectado, setSapConectado, ocEnSap, setOcEnSap }: any) {
  const [cargando, setCargando] = useState(false);
  const [sapScreen, setSapScreen] = useState({
    transaccion: "SAP Easy Access",
    msg: sapConectado ? "Conectado a PRD_FORTALAB" : "No conectado al servidor SAP",
    color: sapConectado ? "#DFF0D8" : "#F2DEDE",
    txtColor: sapConectado ? "#3C763D" : "#A94442",
    campos: {} as any
  });

  const ocsValidas = ocValidadas.filter((o: OC) => o.estadoFinal === "✅ Validado");
  // Agrupar por OC
  const ocsUnicas = Array.from(new Set<string>(ocsValidas.map((o: OC) => o.nroOC)));

  const handleConectar = async () => {
    setSapScreen({ ...sapScreen, msg: "Iniciando win32com.client...", color: "#FCF8E3", txtColor: "#8A6D3B" });
    await new Promise(r => setTimeout(r, 1500));
    setSapConectado(true);
    setSapScreen({ transaccion: "SAP Easy Access", msg: "Conectado a PRD_FORTALAB", color: "#DFF0D8", txtColor: "#3C763D", campos: {} });
  };

  const iniciarCarga = async () => {
    setCargando(true);
    const resultados: SAPResult[] = [];
    
    for (const ocId of ocsUnicas) {
      const lineas = ocsValidas.filter((o: OC) => o.nroOC === ocId);
      const cliente = lineas[0].cliente;
      
      setSapScreen({ transaccion: "VA01", msg: "Abriendo transacción VA01...", color: "#FCF8E3", txtColor: "#8A6D3B", campos: {} });
      await new Promise(r => setTimeout(r, 800));
      
      setSapScreen({ transaccion: "VA01", msg: "Ingresando tipo de orden ZOR...", color: "#FCF8E3", txtColor: "#8A6D3B", campos: { AUART: 'ZOR' } });
      await new Promise(r => setTimeout(r, 800));
      
      setSapScreen({ transaccion: "VA01 - Crear Orden", msg: `Configurando cliente ${cliente}...`, color: "#FCF8E3", txtColor: "#8A6D3B", campos: { AUART: 'ZOR', SOLD_TO: cliente, BSTKD: ocId } });
      await new Promise(r => setTimeout(r, 1000));
      
      setSapScreen({ transaccion: "VA01 - Crear Orden", msg: `Cargando ${lineas.length} líneas de posición...`, color: "#FCF8E3", txtColor: "#8A6D3B", campos: { AUART: 'ZOR', SOLD_TO: cliente, BSTKD: ocId } });
      await new Promise(r => setTimeout(r, 1200));
      
      setSapScreen({ transaccion: "VA01 - Crear Orden", msg: "Guardando pedido (Ctrl+S)...", color: "#FCF8E3", txtColor: "#8A6D3B", campos: { AUART: 'ZOR', SOLD_TO: cliente, BSTKD: ocId } });
      await new Promise(r => setTimeout(r, 800));
      
      const nroPedido = `400${Math.floor(Math.random() * 900000) + 100000}`;
      setSapScreen({ transaccion: "VA01", msg: `El pedido estándar ${nroPedido} se ha grabado.`, color: "#DFF0D8", txtColor: "#3C763D", campos: {} });
      
      resultados.push({ nroOCCliente: ocId, cliente, pedidoSAP: nroPedido, tipo: "Estándar" });
      await new Promise(r => setTimeout(r, 1500));
      
      if (cliente === "3B") {
        setSapScreen({ transaccion: "VA01", msg: "Creando pedido intercompañía Prosen...", color: "#FCF8E3", txtColor: "#8A6D3B", campos: { AUART: 'ZOR', SOLD_TO: 'Prosen Logística' } });
        await new Promise(r => setTimeout(r, 1500));
        const nroProsen = `400${Math.floor(Math.random() * 900000) + 100000}`;
        setSapScreen({ transaccion: "VA01", msg: `El pedido estándar ${nroProsen} se ha grabado.`, color: "#DFF0D8", txtColor: "#3C763D", campos: {} });
        resultados.push({ nroOCCliente: ocId, cliente: "Prosen Logística", pedidoSAP: nroProsen, tipo: "Intercompañía" });
        await new Promise(r => setTimeout(r, 1500));
      }
    }
    
    setOcEnSap([...ocEnSap, ...resultados]);
    setCargando(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 space-y-6">
        <div className="bg-white p-6 rounded-lg shadow border border-gray-100">
          <h3 className="text-lg font-medium text-[#1F3864] mb-4 border-b pb-2">Panel de Control</h3>
          
          <div className="flex items-center gap-2 mb-4">
            <span className="font-medium">Estado SAP:</span>
            {sapConectado ? 
              <span className="text-green-600 font-bold flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-green-500"></span> Conectado</span> : 
              <span className="text-red-600 font-bold flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-500"></span> Desconectado</span>
            }
          </div>
          
          {!sapConectado ? (
            <button onClick={handleConectar} className="w-full bg-[#2E75B6] text-white px-4 py-2 rounded-md hover:bg-[#1F3864] transition-colors">
              🔌 Conectar SAP GUI
            </button>
          ) : (
            <div className="space-y-4">
              <div className="bg-gray-50 p-3 rounded text-sm text-gray-700 border border-gray-200">
                <p><strong>Usuario:</strong> BOT_RPA_06</p>
                <p><strong>Sistema:</strong> PRD_FORTALAB</p>
                <p><strong>Mandante:</strong> 300</p>
              </div>
              <button onClick={() => setSapConectado(false)} className="w-full bg-gray-200 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-300 transition-colors">
                Desconectar
              </button>
            </div>
          )}
          
          <div className="mt-6 pt-4 border-t border-gray-200">
            <label className="flex items-center gap-2 text-sm text-gray-600 mb-4">
              <input type="checkbox" checked disabled className="rounded text-[#2E75B6]" />
              Modo simulación (sin SAP real)
            </label>
            
            {ocsUnicas.length > 0 ? (
              <div>
                <p className="text-sm font-medium mb-2">{ocsUnicas.length} órdenes listas para cargar</p>
                <button 
                  onClick={iniciarCarga}
                  disabled={!sapConectado || cargando}
                  className="w-full bg-green-600 text-white px-4 py-3 rounded-md hover:bg-green-700 disabled:opacity-50 font-bold flex justify-center items-center gap-2"
                >
                  {cargando ? <RefreshCw className="animate-spin" size={18} /> : <Play size={18} />}
                  {cargando ? 'Procesando...' : 'Iniciar Carga VA01'}
                </button>
              </div>
            ) : (
              <div className="bg-yellow-50 p-3 rounded text-sm text-yellow-800 border border-yellow-200">
                No hay órdenes validadas sin excepciones.
              </div>
            )}
          </div>
        </div>
        
        {ocEnSap.length > 0 && (
          <div className="bg-white p-4 rounded-lg shadow border border-gray-100">
            <h3 className="text-md font-medium text-[#1F3864] mb-3">Resultados de Generación</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-2 py-1 text-left">OC Cliente</th>
                    <th className="px-2 py-1 text-left">Pedido SAP</th>
                  </tr>
                </thead>
                <tbody>
                  {ocEnSap.map((r: SAPResult, i: number) => (
                    <tr key={i} className="border-t">
                      <td className="px-2 py-1">{r.nroOCCliente}</td>
                      <td className="px-2 py-1 font-mono font-bold text-green-700">{r.pedidoSAP}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
      
      <div className="lg:col-span-8">
        <div className="bg-white p-6 rounded-lg shadow border border-gray-100 h-full">
          <h3 className="text-lg font-medium text-[#1F3864] mb-4 border-b pb-2">Simulador de Pantalla SAP</h3>
          
          {/* SAP GUI MOCK */}
          <div className="border-2 border-gray-400 rounded-sm overflow-hidden shadow-lg bg-[#F5F5F5] font-sans text-sm max-w-3xl mx-auto">
            {/* Header */}
            <div className="bg-[#555555] text-white px-3 py-1 font-bold flex justify-between text-xs">
              <span>{sapScreen.transaccion}</span>
              <span>SAP GUI</span>
            </div>
            {/* Menu */}
            <div className="bg-[#F0F0F0] px-3 py-1 text-xs border-b border-gray-300 flex gap-4">
              <span>Sistema</span><span>Favoritos</span><span>Detalles</span><span>Ayuda</span>
            </div>
            {/* Toolbar */}
            <div className="bg-[#E0E0E0] px-3 py-2 border-b-2 border-gray-400 flex items-center gap-4">
              <span className="text-lg tracking-widest text-gray-600">✔ 💾 ◀ ▶ ✖</span>
              <input type="text" value={sapScreen.transaccion.split(' ')[0]} readOnly className="border border-[#0066CC] bg-white px-2 py-0.5 w-48 outline-none" />
            </div>
            {/* Body */}
            <div className="p-6 min-h-[350px]">
              {sapScreen.transaccion.startsWith("VA01") && (
                <div>
                  <h4 className="text-base font-bold text-gray-800 mb-4">Crear Orden de Cliente: Acceso</h4>
                  
                  <div className="flex items-center mb-2">
                    <div className="w-40 text-gray-700">Clase de pedido</div>
                    <div className="border border-[#0066CC] bg-white px-2 py-0.5 w-32">{sapScreen.campos.AUART || 'ZOR'}</div>
                  </div>
                  <div className="h-4"></div>
                  <div className="flex items-center mb-2">
                    <div className="w-40 text-gray-700">Organización ventas</div>
                    <div className="border border-gray-400 bg-white px-2 py-0.5 w-32">{sapScreen.campos.VKORG || '1000'}</div>
                  </div>
                  <div className="flex items-center mb-2">
                    <div className="w-40 text-gray-700">Canal distribución</div>
                    <div className="border border-gray-400 bg-white px-2 py-0.5 w-32">{sapScreen.campos.VTWEG || '10'}</div>
                  </div>
                  <div className="flex items-center mb-2">
                    <div className="w-40 text-gray-700">División</div>
                    <div className="border border-gray-400 bg-white px-2 py-0.5 w-32">{sapScreen.campos.SPART || '00'}</div>
                  </div>
                  
                  {sapScreen.campos.SOLD_TO && (
                    <>
                      <hr className="my-4 border-gray-300" />
                      <div className="flex items-center mb-2">
                        <div className="w-40 text-gray-700">Solicitante</div>
                        <div className="border border-gray-400 bg-white px-2 py-0.5 w-64">{sapScreen.campos.SOLD_TO}</div>
                      </div>
                      <div className="flex items-center mb-2">
                        <div className="w-40 text-gray-700">Nº pedido cliente</div>
                        <div className="border border-gray-400 bg-white px-2 py-0.5 w-64">{sapScreen.campos.BSTKD}</div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
            {/* Footer */}
            <div className="px-3 py-1 text-xs font-medium border-t" style={{ backgroundColor: sapScreen.color, color: sapScreen.txtColor, borderColor: '#D6E9C6' }}>
              {sapScreen.msg}
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}

function Notificacion({ ocEnSap }: { ocEnSap: SAPResult[] }) {
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  
  const ocSeleccionada = ocEnSap.length > 0 ? ocEnSap[0] : { nroOCCliente: "OC-DEMO-123", cliente: "Cliente Demo", pedidoSAP: "400123456" };
  const fechaEntrega = format(addDays(new Date(), 5), "dd/MM/yyyy");

  const handleEnviar = async () => {
    setEnviando(true);
    await new Promise(r => setTimeout(r, 1500));
    setEnviando(false);
    setEnviado(true);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white p-6 rounded-lg shadow border border-gray-100">
        <h3 className="text-lg font-medium text-[#1F3864] mb-4 border-b pb-2">Configuración del Correo</h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Destinatarios</label>
            <input type="text" className="w-full border border-gray-300 rounded-md px-3 py-2" defaultValue="petra@fortalab.com; almacen@fortalab.com" />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Seleccionar OC a notificar</label>
            <select className="w-full border border-gray-300 rounded-md px-3 py-2 bg-white">
              {ocEnSap.length > 0 ? (
                ocEnSap.map((oc, i) => <option key={i}>{oc.nroOCCliente} - {oc.cliente}</option>)
              ) : (
                <option>OC-DEMO-123 - Cliente Demo</option>
              )}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Asunto</label>
            <input type="text" className="w-full border border-gray-300 rounded-md px-3 py-2" value={`[BOT] Carga confirmada — OC ${ocSeleccionada.nroOCCliente} — ${ocSeleccionada.cliente}`} readOnly />
          </div>
          
          <div className="pt-4">
            <button 
              onClick={handleEnviar}
              disabled={enviando || enviado}
              className={`w-full text-white px-4 py-2 rounded-md font-medium flex justify-center items-center gap-2 transition-colors ${
                enviado ? 'bg-green-600' : 'bg-[#2E75B6] hover:bg-[#1F3864]'
              } disabled:opacity-70`}
            >
              {enviando ? <RefreshCw className="animate-spin" size={18} /> : enviado ? <CheckSquare size={18} /> : <Mail size={18} />}
              {enviando ? 'Conectando a SMTP...' : enviado ? 'Correo Enviado' : 'Simular Envío'}
            </button>
          </div>
        </div>
      </div>
      
      <div className="bg-white p-6 rounded-lg shadow border border-gray-100">
        <h3 className="text-lg font-medium text-[#1F3864] mb-4 border-b pb-2">Preview del Correo</h3>
        
        <div className="border border-gray-200 rounded-md p-6 bg-white text-gray-800 text-sm shadow-sm">
          <div className="mb-4 pb-4 border-b border-gray-100">
            <p><strong className="text-gray-600">De:</strong> bot.rpa@fortalab.com</p>
            <p><strong className="text-gray-600">Para:</strong> petra@fortalab.com; almacen@fortalab.com</p>
            <p><strong className="text-gray-600">Asunto:</strong> [BOT] Carga confirmada — OC {ocSeleccionada.nroOCCliente} — {ocSeleccionada.cliente}</p>
          </div>
          
          <p className="mb-4">Hola equipo,</p>
          <p className="mb-4">El Bot #6 ha procesado y cargado exitosamente la siguiente orden en SAP:</p>
          
          <h4 className="font-bold text-[#1F3864] mb-2">Resumen de Carga</h4>
          <table className="w-full border-collapse mb-6 text-xs">
            <thead>
              <tr className="bg-[#1F3864] text-white">
                <th className="border border-gray-300 p-2">Mes</th>
                <th className="border border-gray-300 p-2">Cliente</th>
                <th className="border border-gray-300 p-2">Destino</th>
                <th className="border border-gray-300 p-2">Carga Forta</th>
                <th className="border border-gray-300 p-2">Pallets</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-gray-300 p-2 text-center">{format(new Date(), 'MMMM')}</td>
                <td className="border border-gray-300 p-2 text-center">{ocSeleccionada.cliente}</td>
                <td className="border border-gray-300 p-2 text-center">CEDIS Principal</td>
                <td className="border border-gray-300 p-2 text-center">{fechaEntrega}</td>
                <td className="border border-gray-300 p-2 text-center">14</td>
              </tr>
            </tbody>
          </table>
          
          <h4 className="font-bold text-[#2E75B6] mb-2">Detalle de Liberaciones</h4>
          <table className="w-full border-collapse mb-6 text-xs">
            <thead>
              <tr className="bg-[#2E75B6] text-white">
                <th className="border border-gray-300 p-2">Pedido SAP</th>
                <th className="border border-gray-300 p-2">SKU Cliente</th>
                <th className="border border-gray-300 p-2">SKU Forta</th>
                <th className="border border-gray-300 p-2">Cantidad</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-gray-300 p-2 text-center font-bold">{ocSeleccionada.pedidoSAP}</td>
                <td className="border border-gray-300 p-2 text-center">CLI-9988</td>
                <td className="border border-gray-300 p-2 text-center">FRT-001</td>
                <td className="border border-gray-300 p-2 text-center">120</td>
              </tr>
              <tr>
                <td className="border border-gray-300 p-2 text-center font-bold">{ocSeleccionada.pedidoSAP}</td>
                <td className="border border-gray-300 p-2 text-center">CLI-5544</td>
                <td className="border border-gray-300 p-2 text-center">FRT-005</td>
                <td className="border border-gray-300 p-2 text-center">60</td>
              </tr>
            </tbody>
          </table>
          
          <div className="mt-8 pt-4 border-t border-gray-100 text-xs text-gray-500">
            🤖 Generado automáticamente por Bot #6 — CoE Automatización Fortalab<br/>
            Por favor no responder a este correo.
          </div>
        </div>
      </div>
    </div>
  );
}

function LogAuditoria({ log }: { log: LogEntry[] }) {
  return (
    <div className="bg-white p-6 rounded-lg shadow border border-gray-100">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-medium text-[#1F3864]">Registro Detallado de Transacciones</h3>
        <button className="bg-gray-100 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-200 text-sm font-medium flex items-center gap-2 border border-gray-300">
          <Download size={16} /> Exportar CSV
        </button>
      </div>
      
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Timestamp</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Canal</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">N° OC</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Cliente</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">SAP</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Estado</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">Duración</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Errores</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {log.map((l, i) => (
              <tr key={i} className={`hover:bg-gray-50 ${l.estado === 'Excepción' ? 'bg-red-50/30' : ''}`}>
                <td className="px-4 py-2 text-gray-600 whitespace-nowrap">{l.timestamp}</td>
                <td className="px-4 py-2">{l.canal}</td>
                <td className="px-4 py-2 font-medium">{l.nroOCCliente}</td>
                <td className="px-4 py-2">{l.cliente}</td>
                <td className="px-4 py-2 font-mono text-xs">{l.nroPedidoSAP}</td>
                <td className="px-4 py-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    l.estado === 'Cargada SAP' ? 'bg-green-100 text-green-800' : 
                    l.estado === 'Excepción' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {l.estado}
                  </span>
                </td>
                <td className="px-4 py-2 text-right">{l.duracion}s</td>
                <td className="px-4 py-2 text-xs text-gray-500 truncate max-w-[200px]" title={l.errores}>{l.errores}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
