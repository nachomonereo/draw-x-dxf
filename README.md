# DRAW-X — Drawing to DXF

**Live Web App (GitHub Pages):** [https://nachomonereo.github.io/draw-x-dxf/](https://nachomonereo.github.io/draw-x-dxf/)  
**GitHub Repository:** [https://github.com/nachomonereo/draw-x-dxf](https://github.com/nachomonereo/draw-x-dxf)  
**Languages:** Español (`ES`) · English (`EN`) · Nederlands (`NL`)

Aplicación web autónoma (sin instalación ni servidor backend, estilo arquitectónico Swiss-grid) para subir una foto o boceto de un dibujo, reconocer automáticamente cuadrados, rectángulos, polígonos, curvas y círculos, fijar medidas reales en milímetros y exportar un archivo `.DXF` escalado 1:1 listo para CNC/CAD.

## Flujo rápido en taller
1. **Subir Foto / Dibujo**: Haz clic en `SUBIR O HACER FOTO`, arrastra una imagen o pega (`Ctrl+V`).
2. **Medida Real (mm) y Ángulos**:
   - Toca cualquier lado sobre la foto y escribe su medida real en `mm`, `cm` o `m`.
   - Cada segmento fijado queda bloqueado en **rojo (`#C83228`)** y las demás modificaciones no alteran las medidas ya fijadas.
   - Puedes definir el **ángulo del objeto** (`Ángulo objeto`) o hacer clic en cualquier **vértice** para fijar un ángulo interior exacto (`45°`, `90°`, `120°`, `135°` o personalizado).
3. **Ajustes Rápidos**:
   - `AUTO 90°` — Rectifica rectángulos/cuadrados o conserva ángulos exactos del boceto.
   - `AUTO CÍRCULO` — Exporta círculos como entidad DXF `CIRCLE` nativa o como polilínea.
   - `Ángulo mín. curva (3°–35°)` — Controla el número de segmentos de la polilínea en curvas.
   - `Cerrar líneas (0–8 px)` — Tolerancia para cerrar trazos abiertos en dibujos a mano.
   - **Puntos de control y borrado**: arrastra vértices, usa `+ Punto` / `− Punto` (o doble clic en bordes/vértices) y pulsa **`Delete` (`Supr`)** para borrar piezas o vértices (`Ctrl+Z` para deshacer).
   - **Navegación con zoom**: pulsa `MOVER`, mantén `Espacio + arrastrar`, o arrastra con **clic derecho / botón central**.
4. **Exportar `.DXF`**: Descarga directa en escala 1:1 milímetros (`$INSUNITS = 4`, capas `01_CUT_EXTERIOR`, `02_CUT_INTERIOR`, `04_PART_LABELS`).

## Ejecutar en local
Haz doble clic en `INICIAR-DRAW-X.bat` o ejecuta:
```bash
python -m http.server 8090
```
y abre `http://localhost:8090/`.
