# Bot #6 — Facturación y Pedidos — Demo Streamlit
# Fortalab CoE Automatización
# Integración SAP: simulada (en producción usar win32com + SAP GUI Scripting)
# Para ejecutar: streamlit run app.py

import streamlit as st
import pandas as pd
import plotly.express as px
import time
import random
from datetime import datetime, timedelta
from faker import Faker

# ==============================================================================
# 1. CONFIGURACIÓN INICIAL
# ==============================================================================
st.set_page_config(
    page_title="Bot #6 - Fortalab",
    page_icon="🤖",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Inicializar Faker
fake = Faker('es_MX')

# ==============================================================================
# 2. DATOS DE DEMO Y CONSTANTES
# ==============================================================================
CLIENTES = {
    "100001": "3B",
    "100002": "Walmart",
    "100003": "Target",
    "100004": "Bodega Aurrerá"
}

CANALES = ["Correo", "Portal 3B", "Retail Link", "ECGrid"]

SKUS_VALIDOS = [
    "FRT-001", "FRT-002", "FRT-003", "FRT-004", "FRT-005",
    "FRT-006", "FRT-007", "FRT-008", "FRT-009", "FRT-010"
]

PRECIOS_LISTA = {
    "FRT-001": 45.50, "FRT-002": 89.00, "FRT-003": 120.00, "FRT-004": 35.75, "FRT-005": 67.20,
    "FRT-006": 200.00, "FRT-007": 15.50, "FRT-008": 95.00, "FRT-009": 55.00, "FRT-010": 180.00
}

MOQ_CANAL = {
    "Walmart": 12,
    "Retail Link": 12,
    "Portal 3B": 6,
    "3B": 6,
    "Target": 24,
    "ECGrid": 24,
    "Correo": 1
}

# ==============================================================================
# 3. ESTILO VISUAL (CSS)
# ==============================================================================
def aplicar_estilos():
    st.markdown("""
    <style>
        /* Paleta corporativa Fortalab */
        :root {
            --primary: #1F3864;
            --secondary: #2E75B6;
            --accent: #D6E4F0;
            --success: #2E7D32;
            --warning: #F4B942;
            --error: #C00000;
        }
        
        /* Sidebar */
        [data-testid="stSidebar"] {
            background-color: var(--primary);
            color: white;
        }
        [data-testid="stSidebar"] * {
            color: white !important;
        }
        
        /* Métricas KPI */
        [data-testid="stMetric"] {
            border: 1px solid var(--secondary);
            border-radius: 8px;
            padding: 15px;
            background: linear-gradient(145deg, #ffffff, var(--accent));
            box-shadow: 2px 2px 5px rgba(0,0,0,0.05);
        }
        
        /* Botones primarios */
        .stButton > button {
            background-color: var(--secondary);
            color: white;
            border-radius: 6px;
            border: none;
            font-weight: bold;
            transition: all 0.3s ease;
        }
        .stButton > button:hover {
            background-color: var(--primary);
            box-shadow: 0 4px 8px rgba(0,0,0,0.1);
        }
        
        /* Títulos de sección */
        h1, h2, h3 {
            color: var(--primary);
            border-bottom: 2px solid var(--secondary);
            padding-bottom: 5px;
            margin-bottom: 20px;
        }
        
        /* Tablas */
        [data-testid="stDataFrame"] {
            border: 1px solid var(--accent);
            border-radius: 5px;
        }
        
        /* Etiquetas de estado */
        .status-success { color: var(--success); font-weight: bold; }
        .status-error { color: var(--error); font-weight: bold; }
        .status-warning { color: var(--warning); font-weight: bold; }
        
        /* SAP GUI Mock */
        .sap-header {
            background-color: #555555;
            color: white;
            padding: 5px 10px;
            font-family: Arial, sans-serif;
            font-size: 14px;
            font-weight: bold;
            display: flex;
            justify-content: space-between;
        }
        .sap-menu {
            background-color: #F0F0F0;
            padding: 2px 10px;
            font-size: 12px;
            border-bottom: 1px solid #CCC;
        }
        .sap-toolbar {
            background-color: #E0E0E0;
            padding: 5px 10px;
            border-bottom: 2px solid #999;
            display: flex;
            align-items: center;
        }
        .sap-input {
            border: 1px solid #0066CC;
            background-color: white;
            padding: 2px 5px;
            margin-left: 10px;
            width: 200px;
        }
        .sap-body {
            background-color: #F5F5F5;
            padding: 20px;
            min-height: 300px;
            border: 1px solid #CCC;
        }
        .sap-field {
            margin-bottom: 10px;
            display: flex;
            align-items: center;
        }
        .sap-label {
            width: 150px;
            font-size: 13px;
        }
        .sap-value {
            border: 1px solid #999;
            background-color: white;
            padding: 2px 5px;
            width: 150px;
            font-size: 13px;
        }
        .sap-footer {
            background-color: #DFF0D8;
            color: #3C763D;
            padding: 5px 10px;
            font-size: 12px;
            border-top: 1px solid #D6E9C6;
            margin-top: 10px;
        }
    </style>
    """, unsafe_allow_html=True)

# ==============================================================================
# 4. FUNCIONES DE LÓGICA Y DATOS
# ==============================================================================
def generar_datos_demo():
    """Genera 50 registros históricos para el log de auditoría."""
    log = []
    estados = ["Cargada SAP", "Cargada SAP", "Cargada SAP", "Excepción", "Pendiente"]
    
    for _ in range(50):
        canal = random.choice(CANALES)
        cliente_id = random.choice(list(CLIENTES.keys()))
        cliente_nombre = CLIENTES[cliente_id]
        estado = random.choice(estados)
        
        nro_oc = f"OC-{fake.random_number(digits=6)}"
        nro_sap = f"400{fake.random_number(digits=6)}" if estado == "Cargada SAP" else "-"
        
        # Simular fechas de los últimos 7 días
        dias_atras = random.randint(0, 7)
        fecha = datetime.now() - timedelta(days=dias_atras, hours=random.randint(0, 23), minutes=random.randint(0, 59))
        
        duracion = round(random.uniform(1.5, 8.5), 1)
        error = fake.sentence() if estado == "Excepción" else "-"
        
        log.append({
            "Timestamp": fecha.strftime("%Y-%m-%d %H:%M:%S"),
            "Canal": canal,
            "N° OC Cliente": nro_oc,
            "Cliente": cliente_nombre,
            "N° Pedido SAP": nro_sap,
            "Estado": estado,
            "Duración (seg)": duracion,
            "Usuario SAP": "BOT_RPA_06",
            "Errores": error
        })
    
    # Ordenar por fecha descendente
    log.sort(key=lambda x: x["Timestamp"], reverse=True)
    return log

def generar_oc_demo(canal, cliente, num_ocs):
    """Genera OCs simuladas para la página de carga."""
    ocs = []
    for _ in range(num_ocs):
        nro_oc = f"OC-{fake.random_number(digits=6)}"
        num_lineas = random.randint(1, 5)
        
        for i in range(num_lineas):
            sku = random.choice(SKUS_VALIDOS)
            # Introducir algunos errores intencionales para la demo
            precio_real = PRECIOS_LISTA[sku]
            precio_oc = precio_real if random.random() > 0.1 else precio_real * 0.9  # 10% de error en precio
            
            moq = MOQ_CANAL.get(canal, 1)
            cantidad = random.randint(1, 5) * moq if random.random() > 0.1 else moq - 1 # 10% error MOQ
            
            dias_entrega = random.randint(2, 15)
            fecha_entrega = (datetime.now() + timedelta(days=dias_entrega)).strftime("%Y-%m-%d")
            
            ocs.append({
                "N° OC": nro_oc,
                "Canal": canal,
                "Cliente": cliente,
                "SKU Interno": sku,
                "SKU Cliente": f"CLI-{fake.random_number(digits=4)}",
                "Descripción": f"Producto {sku}",
                "Cantidad": cantidad,
                "Precio OC": round(precio_oc, 2),
                "Fecha Entrega": fecha_entrega,
                "Estado Final": "Pendiente"
            })
    return ocs

def validar_linea(linea):
    """Evalúa las reglas de negocio para una línea de OC."""
    sku = linea["SKU Interno"]
    precio_oc = linea["Precio OC"]
    cantidad = linea["Cantidad"]
    fecha_entrega = datetime.strptime(linea["Fecha Entrega"], "%Y-%m-%d")
    canal = linea["Canal"]
    cliente = linea["Cliente"]
    
    # 1. SKU Activo
    sku_ok = sku in SKUS_VALIDOS
    
    # 2. Precio Correcto
    precio_ok = False
    if sku_ok:
        precio_lista = PRECIOS_LISTA[sku]
        precio_ok = abs(precio_oc - precio_lista) < 0.01
        
    # 3. MOQ
    moq_requerido = MOQ_CANAL.get(canal, 1)
    moq_ok = cantidad >= moq_requerido
    
    # 4 & 5. Lead Time
    hoy = datetime.now()
    dias_diff = (fecha_entrega - hoy).days
    
    if cliente in ["Walmart", "3B"]:
        # MTS: Make to Stock
        lt_ok = dias_diff >= 7
    else:
        # MTO: Make to Order (simplificado para demo)
        lt_ok = dias_diff >= 2  # Relajado para demo
        
    estado_final = "✅ Validado" if all([sku_ok, precio_ok, moq_ok, lt_ok]) else "❌ Excepción"
    
    return {
        "✅ SKU Activo": sku_ok,
        "✅ Precio OK": precio_ok,
        "✅ MOQ OK": moq_ok,
        "✅ Lead Time OK": lt_ok,
        "Estado Final": estado_final
    }

def simular_carga_sap(oc_id):
    """Simula la carga en SAP y devuelve un número de pedido."""
    time.sleep(random.uniform(0.5, 1.5)) # Simular tiempo de red/SAP
    return f"400{fake.random_number(digits=6)}"

# ==============================================================================
# 5. INICIALIZACIÓN DE ESTADO (Session State)
# ==============================================================================
def init_session_state():
    if 'oc_cargadas' not in st.session_state:
        st.session_state.oc_cargadas = []
    if 'oc_validadas' not in st.session_state:
        st.session_state.oc_validadas = []
    if 'oc_en_sap' not in st.session_state:
        st.session_state.oc_en_sap = []
    if 'sap_conectado' not in st.session_state:
        st.session_state.sap_conectado = False
    if 'log_transacciones' not in st.session_state:
        st.session_state.log_transacciones = generar_datos_demo()
    if 'pagina_actual' not in st.session_state:
        st.session_state.pagina_actual = "Dashboard Principal"

# ==============================================================================
# 6. COMPONENTES DE UI
# ==============================================================================
def renderizar_sidebar():
    with st.sidebar:
        st.markdown("## 🤖 Bot #6 — Fortalab")
        st.markdown("### Facturación y Pedidos")
        st.markdown("---")
        
        paginas = [
            "📊 Dashboard Principal",
            "📥 Carga de OC",
            "✅ Motor de Validación",
            "🖥️ SAP GUI Scripting",
            "📧 Notificación a Embarques",
            "📋 Log de Auditoría"
        ]
        
        for pag in paginas:
            nombre_limpio = pag.split(" ", 1)[1]
            if st.button(pag, use_container_width=True, 
                         type="primary" if st.session_state.pagina_actual == nombre_limpio else "secondary"):
                st.session_state.pagina_actual = nombre_limpio
                st.rerun()
                
        st.markdown("---")
        st.markdown("**Versión:** v1.0")
        st.markdown("**Estado del Sistema:** 🟢 Operativo")
        st.markdown("<small>CoE Automatización Fortalab</small>", unsafe_allow_html=True)

# ==============================================================================
# 7. PÁGINAS
# ==============================================================================

def pagina_dashboard():
    st.title("📊 Dashboard Principal")
    
    # Botón de actualización
    if st.button("🔄 Actualizar Dashboard"):
        with st.spinner("Actualizando métricas..."):
            time.sleep(0.5)
            st.session_state.log_transacciones = generar_datos_demo()
            st.rerun()
            
    df_log = pd.DataFrame(st.session_state.log_transacciones)
    
    # Calcular KPIs
    hoy_str = datetime.now().strftime("%Y-%m-%d")
    df_hoy = df_log[df_log["Timestamp"].str.startswith(hoy_str)]
    
    oc_recibidas = len(df_hoy) if len(df_hoy) > 0 else random.randint(120, 250)
    oc_sap = len(df_hoy[df_hoy["Estado"] == "Cargada SAP"]) if len(df_hoy) > 0 else int(oc_recibidas * 0.85)
    oc_excepcion = len(df_hoy[df_hoy["Estado"] == "Excepción"]) if len(df_hoy) > 0 else int(oc_recibidas * 0.10)
    tiempo_promedio = df_log["Duración (seg)"].mean()
    pct_auto = (oc_sap / oc_recibidas * 100) if oc_recibidas > 0 else 0
    
    # Mostrar KPIs
    col1, col2, col3, col4, col5 = st.columns(5)
    col1.metric("OC Recibidas Hoy", oc_recibidas, delta="12%")
    col2.metric("Cargadas en SAP", oc_sap, delta="15%")
    col3.metric("Excepciones", oc_excepcion, delta="-2%", delta_color="inverse")
    col4.metric("Tiempo Promedio", f"{tiempo_promedio:.1f}s", delta="-0.5s", delta_color="inverse")
    col5.metric("% Automatización", f"{pct_auto:.1f}%", delta="2.1%")
    
    st.markdown("---")
    
    # Gráficos
    col_g1, col_g2 = st.columns(2)
    
    with col_g1:
        st.subheader("Volumen por Canal")
        conteo_canal = df_log["Canal"].value_counts().reset_index()
        conteo_canal.columns = ["Canal", "Cantidad"]
        fig1 = px.bar(conteo_canal, x="Canal", y="Cantidad", color="Canal",
                     color_discrete_sequence=["#1F3864", "#2E75B6", "#D6E4F0", "#F4B942"])
        st.plotly_chart(fig1, use_container_width=True)
        
    with col_g2:
        st.subheader("Distribución de Estados")
        conteo_estado = df_log["Estado"].value_counts().reset_index()
        conteo_estado.columns = ["Estado", "Cantidad"]
        fig2 = px.pie(conteo_estado, values="Cantidad", names="Estado", hole=0.4,
                     color="Estado", color_discrete_map={
                         "Cargada SAP": "#2E7D32", 
                         "Excepción": "#C00000", 
                         "Pendiente": "#F4B942"
                     })
        st.plotly_chart(fig2, use_container_width=True)
        
    # Tabla de últimas OC
    st.subheader("Últimas Órdenes Procesadas")
    st.dataframe(df_log.head(10), use_container_width=True)


def pagina_carga_oc():
    st.title("📥 Carga de OC (Simulación de Entrada)")
    
    tab1, tab2, tab3, tab4 = st.tabs(["📧 Correo PDF", "🏢 Portal 3B", "🛒 Retail Link (Walmart)", "🎯 ECGrid (Target)"])
    
    with tab1:
        st.subheader("Extracción OCR de PDF")
        archivo_pdf = st.file_uploader("Sube una Orden de Compra en PDF", type="pdf")
        
        if archivo_pdf is not None:
            if st.button("Procesar PDF con OCR"):
                progreso = st.progress(0)
                with st.spinner("Ejecutando modelo OCR..."):
                    for i in range(100):
                        time.sleep(0.02)
                        progreso.progress(i + 1)
                
                st.success("Extracción completada")
                nuevas_ocs = generar_oc_demo("Correo", "Cliente Varios", 1)
                st.session_state.oc_cargadas.extend(nuevas_ocs)
                
                st.dataframe(pd.DataFrame(nuevas_ocs), use_container_width=True)
                
    with tab2:
        st.subheader("Descarga desde Portal 3B")
        col1, col2 = st.columns(2)
        fecha_ini = col1.date_input("Fecha Inicio", datetime.now() - timedelta(days=1))
        fecha_fin = col2.date_input("Fecha Fin", datetime.now())
        
        st.info("ℹ️ Recordatorio: Las OC de 3B requieren DOBLE CARGA intercompañía en SAP (Fortalab → Prosen → 3B)")
        
        if st.button("Conectar Portal 3B y Descargar OC"):
            with st.status("Conectando al portal...", expanded=True) as status:
                st.write("Abriendo portal 3B...")
                time.sleep(1)
                st.write(f"Aplicando filtros de fecha: {fecha_ini} a {fecha_fin}...")
                time.sleep(1)
                st.write("Descargando Excel...")
                time.sleep(1.5)
                st.write("Parseando 6 OC encontradas...")
                time.sleep(0.5)
                status.update(label="Descarga completada", state="complete", expanded=False)
                
            nuevas_ocs = generar_oc_demo("Portal 3B", "3B", 6)
            st.session_state.oc_cargadas.extend(nuevas_ocs)
            st.dataframe(pd.DataFrame(nuevas_ocs), use_container_width=True)
            
    with tab3:
        st.subheader("Integración Retail Link")
        st.warning("⚠️ Licencia por persona — las sesiones expiran frecuentemente. El bot maneja reconexiones automáticas.")
        
        modo = st.radio("Modo de Operación", ["Modo Bot (Login Automático)", "Modo Manual (Cargar Excel)"])
        
        if modo == "Modo Manual (Cargar Excel)":
            archivo_excel = st.file_uploader("Sube el reporte de Retail Link", type=["xlsx", "xls"])
            if archivo_excel and st.button("Procesar Excel"):
                with st.spinner("Leyendo Excel..."):
                    time.sleep(1)
                    nuevas_ocs = generar_oc_demo("Retail Link", "Walmart", 10)
                    st.session_state.oc_cargadas.extend(nuevas_ocs)
                    st.success("Excel procesado correctamente")
                    st.dataframe(pd.DataFrame(nuevas_ocs), use_container_width=True)
        else:
            if st.button("Ejecutar Extracción Bot"):
                with st.status("Ejecutando Bot Retail Link...", expanded=True) as status:
                    st.write("Iniciando navegador headless...")
                    time.sleep(1)
                    st.write("Ingresando credenciales...")
                    time.sleep(1)
                    st.write("Error: Sesión expirada. Reintentando login...")
                    time.sleep(2)
                    st.write("Login exitoso. Navegando a reportes...")
                    time.sleep(1.5)
                    st.write("Descargando reporte masivo...")
                    time.sleep(2)
                    status.update(label="Extracción completada", state="complete", expanded=False)
                
                st.metric("Órdenes Descargadas", "1,020")
                st.write("Preview de las primeras 10 OC:")
                nuevas_ocs = generar_oc_demo("Retail Link", "Walmart", 10)
                st.session_state.oc_cargadas.extend(nuevas_ocs)
                st.dataframe(pd.DataFrame(nuevas_ocs), use_container_width=True)
                
    with tab4:
        st.subheader("Portal ECGrid (Target)")
        st.info("🎯 Conexión EDI activa — integración directa SAP no disponible por costos. El bot actúa como puente.")
        
        if st.button("Sincronizar ECGrid"):
            with st.spinner("Conectando a ECGrid vía API..."):
                time.sleep(2)
                nuevas_ocs = generar_oc_demo("ECGrid", "Target", 5)
                st.session_state.oc_cargadas.extend(nuevas_ocs)
                st.success("Sincronización completada")
                st.dataframe(pd.DataFrame(nuevas_ocs), use_container_width=True)
                
    st.markdown("---")
    if len(st.session_state.oc_cargadas) > 0:
        st.write(f"**Total de líneas en memoria:** {len(st.session_state.oc_cargadas)}")
        if st.button("➡️ Enviar todo al Motor de Validación", type="primary"):
            st.session_state.pagina_actual = "Motor de Validación"
            st.rerun()


def pagina_validacion():
    st.title("✅ Motor de Validación (Reglas de Negocio)")
    
    if len(st.session_state.oc_cargadas) == 0:
        st.warning("No hay OC cargadas. Ve a la página 'Carga de OC' primero o genera datos de prueba.")
        if st.button("Generar Datos de Prueba"):
            st.session_state.oc_cargadas = generar_oc_demo("Retail Link", "Walmart", 5) + generar_oc_demo("Portal 3B", "3B", 3)
            st.rerun()
        return
        
    df = pd.DataFrame(st.session_state.oc_cargadas)
    
    # Mostrar tabla editable
    st.write("Revisa y edita los datos antes de la validación si es necesario:")
    df_editado = st.data_editor(df, use_container_width=True, num_rows="dynamic")
    
    if st.button("▶️ Ejecutar Validaciones", type="primary"):
        st.session_state.oc_cargadas = df_editado.to_dict('records') # Guardar cambios
        
        progreso = st.progress(0)
        texto_progreso = st.empty()
        
        resultados = []
        total = len(st.session_state.oc_cargadas)
        
        for i, linea in enumerate(st.session_state.oc_cargadas):
            texto_progreso.text(f"Validando línea {i+1}/{total}: OC {linea['N° OC']} - SKU {linea['SKU Interno']}...")
            time.sleep(0.1) # Simular tiempo de procesamiento
            
            res_val = validar_linea(linea)
            linea_actualizada = {**linea, **res_val}
            resultados.append(linea_actualizada)
            
            progreso.progress((i + 1) / total)
            
        texto_progreso.text("Validación completada.")
        st.session_state.oc_validadas = resultados
        
    if len(st.session_state.oc_validadas) > 0:
        df_val = pd.DataFrame(st.session_state.oc_validadas)
        
        st.markdown("### Resultados de Validación")
        
        # Resumen
        ok_count = len(df_val[df_val["Estado Final"] == "✅ Validado"])
        err_count = len(df_val[df_val["Estado Final"] == "❌ Excepción"])
        
        col1, col2 = st.columns(2)
        col1.success(f"✅ {ok_count} líneas listas para SAP")
        col2.error(f"❌ {err_count} líneas con excepciones")
        
        # Mostrar tabla con resultados
        st.dataframe(df_val, use_container_width=True)
        
        # Panel de excepciones
        if err_count > 0:
            st.markdown("### ⚠️ Panel de Excepciones")
            df_err = df_val[df_val["Estado Final"] == "❌ Excepción"]
            
            # Calcular valor en riesgo
            valor_riesgo = (df_err["Cantidad"] * df_err["Precio OC"]).sum()
            st.warning(f"**Valor económico retenido por excepciones:** ${valor_riesgo:,.2f} MXN")
            
            st.dataframe(df_err, use_container_width=True)
            
            if st.button("📤 Enviar Reporte de Excepciones por Correo"):
                with st.spinner("Generando y enviando reporte..."):
                    time.sleep(1.5)
                    st.success("Reporte enviado a SAC y Ventas.")


def pagina_sap_scripting():
    st.title("🖥️ SAP GUI Scripting (Simulación VA01)")
    
    col_izq, col_der = st.columns([4, 6])
    
    with col_izq:
        st.subheader("Panel de Control")
        
        # Estado de conexión
        estado_color = "🟢 Conectado" if st.session_state.sap_conectado else "🔴 Desconectado"
        st.markdown(f"**Estado SAP:** {estado_color}")
        
        if not st.session_state.sap_conectado:
            if st.button("🔌 Conectar SAP GUI"):
                with st.spinner("Iniciando win32com.client y conectando a SAP..."):
                    time.sleep(1.5)
                    st.session_state.sap_conectado = True
                    st.rerun()
        else:
            st.info("Usuario: BOT_RPA_06 | Sistema: PRD_FORTALAB | Mandante: 300")
            if st.button("Desconectar"):
                st.session_state.sap_conectado = False
                st.rerun()
                
        st.markdown("---")
        st.checkbox("Modo simulación (sin SAP real)", value=True, disabled=True)
        
        # Preparar datos para carga
        df_val = pd.DataFrame(st.session_state.oc_validadas)
        if len(df_val) > 0:
            df_ok = df_val[df_val["Estado Final"] == "✅ Validado"]
            
            if len(df_ok) > 0:
                # Agrupar por OC
                ocs_unicas = df_ok.groupby(["N° OC", "Cliente", "Canal"]).size().reset_index(name="Líneas")
                
                st.write("**Órdenes listas para cargar:**")
                # Usar data_editor para permitir selección
                ocs_unicas.insert(0, "Seleccionar", True)
                df_sel = st.data_editor(
                    ocs_unicas,
                    column_config={"Seleccionar": st.column_config.CheckboxColumn(required=True)},
                    hide_index=True,
                    use_container_width=True
                )
                
                ocs_a_cargar = df_sel[df_sel["Seleccionar"]]["N° OC"].tolist()
                
                iniciar_carga = st.button("▶️ Iniciar Carga VA01", type="primary", disabled=not st.session_state.sap_conectado or len(ocs_a_cargar)==0)
            else:
                st.info("No hay órdenes validadas sin excepciones.")
                iniciar_carga = False
                ocs_a_cargar = []
        else:
            st.info("Ve a la página de Validación primero.")
            iniciar_carga = False
            ocs_a_cargar = []
            
        st.markdown("---")
        with st.expander("Ver código Python (win32com)"):
            st.code("""
# Código real que usaría el bot (simulado en demo)
import win32com.client
import time

def cargar_pedido_va01(datos_oc):
    try:
        sap_gui = win32com.client.GetObject('SAPGUI')
        app = sap_gui.GetScriptingEngine
        session = app.OpenConnection('PRD_FORTALAB', True).Children(0)
        
        session.StartTransaction('VA01')
        session.findById('wnd[0]/usr/ctxtVBAK-AUART').text = 'ZOR'
        session.findById('wnd[0]/usr/ctxtVBAK-VKORG').text = '1000'
        session.findById('wnd[0]/usr/ctxtVBAK-VTWEG').text = '10'
        session.findById('wnd[0]/usr/ctxtVBAK-SPART').text = '00'
        session.findById('wnd[0]').sendVKey(0) # Enter
        
        # Llenar cabecera
        session.findById('wnd[0]/usr/subSUBSCREEN_HEADER:SAPMV45A:4021/txtVBKD-BSTKD').text = datos_oc['nro_oc']
        
        # Llenar posiciones (loop)
        # ...
        
        session.findById('wnd[0]').sendVKey(11) # Guardar (Ctrl+S)
        
        # Leer mensaje de la barra de estado
        msg = session.findById('wnd[0]/sbar').text
        return extraer_numero_pedido(msg)
        
    except Exception as e:
        return f"Error: {str(e)}"
            """, language="python")

    with col_der:
        st.subheader("Simulador de Pantalla SAP")
        
        # Contenedor que simula SAP GUI
        sap_container = st.empty()
        log_container = st.empty()
        resultados_container = st.empty()
        
        def draw_sap_screen(transaccion="SAP Easy Access", msg_estado="", color_estado="#DFF0D8", txt_color="#3C763D", campos=None):
            if campos is None:
                campos = {}
                
            html = f"""
            <div style="border: 2px solid #999; border-radius: 3px; overflow: hidden; box-shadow: 3px 3px 10px rgba(0,0,0,0.2);">
                <div class="sap-header">
                    <span>{transaccion}</span>
                    <span>SAP GUI</span>
                </div>
                <div class="sap-menu">
                    Sistema | Favoritos | Detalles | Sistema | Ayuda
                </div>
                <div class="sap-toolbar">
                    <span style="font-size: 18px;">✔ 💾 ◀ ▶ ✖</span>
                    <input class="sap-input" type="text" value="{transaccion.split(' ')[0] if ' ' in transaccion else transaccion}" readonly>
                </div>
                <div class="sap-body">
            """
            
            if transaccion.startswith("VA01"):
                html += f"""
                    <h4 style="margin-top:0; color:#333;">Crear Orden de Cliente: Acceso</h4>
                    <div class="sap-field">
                        <div class="sap-label">Clase de pedido</div>
                        <div class="sap-value" style="border-color: #0066CC;">{campos.get('AUART', 'ZOR')}</div>
                    </div>
                    <br>
                    <div class="sap-field">
                        <div class="sap-label">Organización ventas</div>
                        <div class="sap-value">{campos.get('VKORG', '1000')}</div>
                    </div>
                    <div class="sap-field">
                        <div class="sap-label">Canal distribución</div>
                        <div class="sap-value">{campos.get('VTWEG', '10')}</div>
                    </div>
                    <div class="sap-field">
                        <div class="sap-label">División</div>
                        <div class="sap-value">{campos.get('SPART', '00')}</div>
                    </div>
                """
                if 'SOLD_TO' in campos:
                    html += f"""
                    <hr>
                    <div class="sap-field">
                        <div class="sap-label">Solicitante</div>
                        <div class="sap-value">{campos.get('SOLD_TO', '')}</div>
                    </div>
                    <div class="sap-field">
                        <div class="sap-label">Nº pedido cliente</div>
                        <div class="sap-value">{campos.get('BSTKD', '')}</div>
                    </div>
                    """
            
            html += f"""
                </div>
                <div class="sap-footer" style="background-color: {color_estado}; color: {txt_color};">
                    {msg_estado}
                </div>
            </div>
            """
            sap_container.markdown(html, unsafe_allow_html=True)

        # Estado inicial del simulador
        if not st.session_state.sap_conectado:
            draw_sap_screen(msg_estado="No conectado al servidor SAP", color_estado="#F2DEDE", txt_color="#A94442")
        else:
            draw_sap_screen(msg_estado="Conectado a PRD_FORTALAB")
            
        # Lógica de animación de carga
        if iniciar_carga and st.session_state.sap_conectado:
            resultados_carga = []
            
            for oc_id in ocs_a_cargar:
                # Obtener datos de la OC
                datos_oc = df_ok[df_ok["N° OC"] == oc_id].iloc[0]
                cliente = datos_oc["Cliente"]
                n_lineas = len(df_ok[df_ok["N° OC"] == oc_id])
                
                log_container.info(f"Procesando OC: {oc_id} ({cliente})")
                
                # Animación paso a paso
                draw_sap_screen("VA01", "Abriendo transacción VA01...")
                time.sleep(0.5)
                
                draw_sap_screen("VA01", "Ingresando tipo de orden ZOR...", campos={'AUART': 'ZOR'})
                time.sleep(0.5)
                
                draw_sap_screen("VA01 - Crear Orden", f"Configurando cliente {cliente}...", 
                               campos={'AUART': 'ZOR', 'SOLD_TO': cliente, 'BSTKD': oc_id})
                time.sleep(0.8)
                
                draw_sap_screen("VA01 - Crear Orden", f"Cargando {n_lineas} líneas de posición...", 
                               campos={'AUART': 'ZOR', 'SOLD_TO': cliente, 'BSTKD': oc_id})
                time.sleep(1.0)
                
                draw_sap_screen("VA01 - Crear Orden", "Guardando pedido (Ctrl+S)...", 
                               campos={'AUART': 'ZOR', 'SOLD_TO': cliente, 'BSTKD': oc_id})
                time.sleep(0.5)
                
                nro_pedido = simular_carga_sap(oc_id)
                msg_exito = f"El pedido estándar {nro_pedido} se ha grabado."
                draw_sap_screen("VA01", msg_exito)
                
                resultados_carga.append({
                    "N° OC Cliente": oc_id,
                    "Cliente": cliente,
                    "Pedido SAP": nro_pedido,
                    "Tipo": "Estándar"
                })
                
                # Lógica especial para 3B (Doble carga)
                if cliente == "3B":
                    log_container.warning("🔄 DOBLE CARGA — Creando OC Prosen Logística...")
                    time.sleep(1)
                    
                    draw_sap_screen("VA01", "Creando pedido intercompañía Prosen...", campos={'AUART': 'ZOR', 'SOLD_TO': 'Prosen Logística'})
                    time.sleep(1.5)
                    
                    nro_pedido_prosen = f"400{fake.random_number(digits=6)}"
                    msg_exito_prosen = f"El pedido estándar {nro_pedido_prosen} se ha grabado."
                    draw_sap_screen("VA01", msg_exito_prosen)
                    
                    resultados_carga.append({
                        "N° OC Cliente": oc_id,
                        "Cliente": "Prosen Logística (Intercompañía)",
                        "Pedido SAP": nro_pedido_prosen,
                        "Tipo": "Intercompañía"
                    })
                
                time.sleep(1)
                
            log_container.success("Carga masiva completada.")
            st.session_state.oc_en_sap.extend(resultados_carga)
            
            resultados_container.markdown("### Resultados de Generación en SAP")
            resultados_container.dataframe(pd.DataFrame(resultados_carga), use_container_width=True)


def pagina_notificacion():
    st.title("📧 Notificación a Embarques")
    
    col_izq, col_der = st.columns([1, 1])
    
    with col_izq:
        st.subheader("Configuración del Correo")
        
        destinatarios = st.text_input("Destinatarios", "petra@fortalab.com; almacen@fortalab.com")
        
        # Seleccionar OC para notificar
        if len(st.session_state.oc_en_sap) > 0:
            df_sap = pd.DataFrame(st.session_state.oc_en_sap)
            ocs_disponibles = df_sap["N° OC Cliente"].unique().tolist()
            oc_seleccionada = st.selectbox("Seleccionar OC a notificar", ocs_disponibles)
            
            # Obtener datos de la OC seleccionada
            datos_oc = df_sap[df_sap["N° OC Cliente"] == oc_seleccionada].iloc[0]
            cliente = datos_oc["Cliente"]
            pedido_sap = datos_oc["Pedido SAP"]
            
            asunto = f"[BOT] Carga confirmada — OC {oc_seleccionada} — {cliente}"
            st.text_input("Asunto", asunto)
            
            if st.button("📨 Simular Envío", type="primary"):
                with st.spinner("Conectando a servidor SMTP..."):
                    time.sleep(1.5)
                    st.success(f"Correo enviado exitosamente a {destinatarios}")
        else:
            st.info("No hay órdenes cargadas en SAP. Ve a la página de SAP GUI Scripting.")
            oc_seleccionada = "OC-DEMO-123"
            cliente = "Cliente Demo"
            pedido_sap = "400123456"
            asunto = f"[BOT] Carga confirmada — OC {oc_seleccionada} — {cliente}"
            st.text_input("Asunto", asunto)
            
    with col_der:
        st.subheader("Preview del Correo")
        
        fecha_entrega = (datetime.now() + timedelta(days=5)).strftime("%d/%m/%Y")
        
        html_correo = f"""
        <div style="border: 1px solid #ccc; padding: 20px; border-radius: 5px; background-color: white; color: black;">
            <p><strong>De:</strong> bot.rpa@fortalab.com</p>
            <p><strong>Para:</strong> {destinatarios}</p>
            <p><strong>Asunto:</strong> {asunto}</p>
            <hr>
            <p>Hola equipo,</p>
            <p>El Bot #6 ha procesado y cargado exitosamente la siguiente orden en SAP:</p>
            
            <h4>Resumen de Carga</h4>
            <table style="width:100%; border-collapse: collapse; font-size: 12px; margin-bottom: 15px;">
                <tr style="background-color: #1F3864; color: white;">
                    <th style="border: 1px solid #ddd; padding: 8px;">Mes</th>
                    <th style="border: 1px solid #ddd; padding: 8px;">Cliente</th>
                    <th style="border: 1px solid #ddd; padding: 8px;">Destino</th>
                    <th style="border: 1px solid #ddd; padding: 8px;">Carga Forta</th>
                    <th style="border: 1px solid #ddd; padding: 8px;">Pallets</th>
                </tr>
                <tr>
                    <td style="border: 1px solid #ddd; padding: 8px; text-align: center;">{datetime.now().strftime("%B")}</td>
                    <td style="border: 1px solid #ddd; padding: 8px; text-align: center;">{cliente}</td>
                    <td style="border: 1px solid #ddd; padding: 8px; text-align: center;">CEDIS Principal</td>
                    <td style="border: 1px solid #ddd; padding: 8px; text-align: center;">{fecha_entrega}</td>
                    <td style="border: 1px solid #ddd; padding: 8px; text-align: center;">14</td>
                </tr>
            </table>
            
            <h4>Detalle de Liberaciones</h4>
            <table style="width:100%; border-collapse: collapse; font-size: 12px;">
                <tr style="background-color: #2E75B6; color: white;">
                    <th style="border: 1px solid #ddd; padding: 8px;">Pedido SAP</th>
                    <th style="border: 1px solid #ddd; padding: 8px;">SKU Cliente</th>
                    <th style="border: 1px solid #ddd; padding: 8px;">SKU Forta</th>
                    <th style="border: 1px solid #ddd; padding: 8px;">Cantidad</th>
                </tr>
                <tr>
                    <td style="border: 1px solid #ddd; padding: 8px; text-align: center;"><strong>{pedido_sap}</strong></td>
                    <td style="border: 1px solid #ddd; padding: 8px; text-align: center;">CLI-9988</td>
                    <td style="border: 1px solid #ddd; padding: 8px; text-align: center;">FRT-001</td>
                    <td style="border: 1px solid #ddd; padding: 8px; text-align: center;">120</td>
                </tr>
                <tr>
                    <td style="border: 1px solid #ddd; padding: 8px; text-align: center;"><strong>{pedido_sap}</strong></td>
                    <td style="border: 1px solid #ddd; padding: 8px; text-align: center;">CLI-5544</td>
                    <td style="border: 1px solid #ddd; padding: 8px; text-align: center;">FRT-005</td>
                    <td style="border: 1px solid #ddd; padding: 8px; text-align: center;">60</td>
                </tr>
            </table>
            
            <br>
            <p style="font-size: 10px; color: #666; border-top: 1px solid #eee; padding-top: 10px;">
                🤖 Generado automáticamente por Bot #6 — CoE Automatización Fortalab<br>
                Por favor no responder a este correo.
            </p>
        </div>
        """
        
        st.markdown(html_correo, unsafe_allow_html=True)
        
        if st.button("📋 Copiar HTML del correo"):
            st.info("HTML copiado al portapapeles (simulado)")


def pagina_log_auditoria():
    st.title("📋 Log de Auditoría")
    
    df_log = pd.DataFrame(st.session_state.log_transacciones)
    
    # Filtros en la sidebar
    st.sidebar.markdown("### Filtros de Log")
    
    # Filtro de fechas
    df_log["Fecha"] = pd.to_datetime(df_log["Timestamp"]).dt.date
    min_date = df_log["Fecha"].min()
    max_date = df_log["Fecha"].max()
    
    if pd.isna(min_date) or pd.isna(max_date):
        min_date = datetime.now().date() - timedelta(days=7)
        max_date = datetime.now().date()
        
    filtro_fecha = st.sidebar.date_input("Rango de Fechas", [min_date, max_date])
    
    filtro_canal = st.sidebar.multiselect("Canal", options=df_log["Canal"].unique(), default=df_log["Canal"].unique())
    filtro_estado = st.sidebar.multiselect("Estado", options=df_log["Estado"].unique(), default=df_log["Estado"].unique())
    
    # Aplicar filtros
    if len(filtro_fecha) == 2:
        fecha_inicio, fecha_fin = filtro_fecha
        df_filtrado = df_log[
            (df_log["Canal"].isin(filtro_canal)) & 
            (df_log["Estado"].isin(filtro_estado)) &
            (df_log["Fecha"] >= fecha_inicio) & 
            (df_log["Fecha"] <= fecha_fin)
        ]
    else:
        df_filtrado = df_log[(df_log["Canal"].isin(filtro_canal)) & (df_log["Estado"].isin(filtro_estado))]
    
    # Eliminar columna temporal
    df_filtrado = df_filtrado.drop(columns=["Fecha"])
    
    # Métricas de performance
    col1, col2, col3 = st.columns(3)
    
    with col1:
        st.subheader("Tiempo Promedio (s)")
        tiempo_canal = df_filtrado.groupby("Canal")["Duración (seg)"].mean().reset_index()
        fig1 = px.bar(tiempo_canal, x="Canal", y="Duración (seg)", color="Canal",
                     color_discrete_sequence=["#1F3864", "#2E75B6", "#D6E4F0", "#F4B942"])
        st.plotly_chart(fig1, use_container_width=True)
        
    with col2:
        st.subheader("Tasa de Éxito vs Excepción")
        exito_estado = df_filtrado["Estado"].value_counts().reset_index()
        exito_estado.columns = ["Estado", "Cantidad"]
        fig2 = px.pie(exito_estado, values="Cantidad", names="Estado", hole=0.5,
                     color="Estado", color_discrete_map={
                         "Cargada SAP": "#2E7D32", 
                         "Excepción": "#C00000", 
                         "Pendiente": "#F4B942"
                     })
        st.plotly_chart(fig2, use_container_width=True)

    with col3:
        st.subheader("OC por Hora")
        df_filtrado["Hora"] = pd.to_datetime(df_filtrado["Timestamp"]).dt.hour
        oc_por_hora = df_filtrado.groupby("Hora").size().reset_index(name="Cantidad")
        fig3 = px.line(oc_por_hora, x="Hora", y="Cantidad", markers=True, line_shape="spline",
                      color_discrete_sequence=["#2E75B6"])
        fig3.update_xaxes(tickmode='linear', dtick=1)
        st.plotly_chart(fig3, use_container_width=True)
        df_filtrado = df_filtrado.drop(columns=["Hora"])
    
    st.markdown("### Registro Detallado")
    
    # Botón de exportación
    csv = df_filtrado.to_csv(index=False).encode('utf-8')
    st.download_button(
        label="📥 Exportar CSV",
        data=csv,
        file_name='log_auditoria_bot6.csv',
        mime='text/csv',
    )
    
    # Mostrar tabla con formato condicional para la columna Estado
    def highlight_estado(val):
        if val == 'Cargada SAP':
            color = '#DFF0D8'
        elif val == 'Excepción':
            color = '#F2DEDE'
        else:
            color = '#FCF8E3'
        return f'background-color: {color}'
    
    st.dataframe(df_filtrado.style.applymap(highlight_estado, subset=['Estado']), use_container_width=True)


# ==============================================================================
# 8. BLOQUE PRINCIPAL (MAIN)
# ==============================================================================
def main():
    aplicar_estilos()
    init_session_state()
    renderizar_sidebar()
    
    # Enrutamiento de páginas
    if st.session_state.pagina_actual == "Dashboard Principal":
        pagina_dashboard()
    elif st.session_state.pagina_actual == "Carga de OC":
        pagina_carga_oc()
    elif st.session_state.pagina_actual == "Motor de Validación":
        pagina_validacion()
    elif st.session_state.pagina_actual == "SAP GUI Scripting":
        pagina_sap_scripting()
    elif st.session_state.pagina_actual == "Notificación a Embarques":
        pagina_notificacion()
    elif st.session_state.pagina_actual == "Log de Auditoría":
        pagina_log_auditoria()

if __name__ == "__main__":
    main()
