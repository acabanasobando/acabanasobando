# Autocontrol 1.0

Aplicación para el control de gastos de combustible y mantenimiento de vehículos.

## Requerimientos para Deploy

### 1. GitHub
Para subir el código a GitHub, sigue estos pasos desde tu terminal local:

1. **Inicializar Git:**
   ```bash
   git init
   ```

2. **Agregar archivos:**
   ```bash
   git add .
   ```

3. **Primer Commit:**
   ```bash
   git commit -m "Primer commit: Versión estable de Autocontrol"
   ```

4. **Vincular con GitHub:**
   (Crea un repositorio vacío en GitHub primero)
   ```bash
   git remote add origin https://github.com/TU_USUARIO/autocontrol-1.0.git
   git branch -M main
   git push -u origin main
   ```

### 2. Netlify
Para desplegar en Netlify:

1. **Conectar Repositorio:** En el panel de Netlify, selecciona "Add new site" > "Import an existing project" y elige tu repositorio de GitHub.
2. **Configuración de Build:**
   - **Build Command:** `npm run build`
   - **Publish directory:** `dist`
3. **Variables de Entorno:**
   Si utilizas funciones de IA, asegúrate de agregar tu `GEMINI_API_KEY` en:
   *Site settings > Environment variables*.

## Desarrollo Local

1. Instalar dependencias:
   ```bash
   npm install
   ```

2. Ejecutar en modo desarrollo:
   ```bash
   npm run dev
   ```

3. Construir para producción:
   ```bash
   npm run build
   ```
