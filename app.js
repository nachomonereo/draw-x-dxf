// ============================================================================
// DRAW-X — Drawing to DXF (Main Application Controller)
// ============================================================================
import {
  detectShapesFromCanvas,
  warpPerspectiveCanvas,
  createSampleSketchCanvas,
  polygonArea,
  polygonCentroid
} from './vision.js?v=26';

import {
  buildScaledCadModel,
  generateDxfString,
  parseDxfToShapes,
  renderDxfSvgMarkup
} from './dxf.js?v=26';

// ============================================================================
// 1. TRILINGUAL I18N (ES default, EN, NL)
// ============================================================================
const I18N = {
  es: {
    subtitle: 'DRAWING TO DXF · HERSOEWOODX',
    step1: 'Foto',
    step2: 'Medida',
    step3: 'DXF',
    btnAdvanced: 'AJUSTES',
    tabSketch: 'Boceto / Líneas',
    tabSolid: 'Silueta / Pieza',
    tabRuler: 'Regla 2 Puntos',
    tabPerspective: 'Enderezar Foto',
    btnPlanPdf: 'Plano / PDF',
    btnInspectDxf: 'Ver / Abrir DXF',
    btnDownloadDxf: 'DESCARGAR .DXF',
    btnShareDxf: 'SHARE',
    btnShareDxfFull: 'SHARE',
    mobSettingsTitle: 'AJUSTES',
    mobBtnUpload: 'FOTO',
    mobBtnShare: 'SHARE',
    expModalTitle: 'SHARE / EXPORT .DXF',
    expOtherAppsTitle: 'ENVIAR A UNA APLICACIÓN...',
    expOtherAppsSub: 'Elegir aplicación del dispositivo para compartir',
    expSaveDxfTitle: 'GUARDAR ARCHIVO .DXF',
    expSaveDxfSub: 'Elegir carpeta o guardar en Archivos / Descargas',
    expPdfTitle: 'GUARDAR PLANO .PDF',
    expPdfSub: 'Plano técnico acotado listo para imprimir o PDF',
    sec01Title: '01 / Subir Dibujo',
    btnReset: 'Restaurar todo',
    uploadTitle: 'SUBIR O HACER FOTO',
    uploadSub: 'Clic, arrastra una imagen o pega (Ctrl+V)',
    samplesLabel: 'Ejemplos:',
    sampleSquare: 'Cuadrado',
    samplePolygons: 'Polígonos',
    sampleLShape: 'Pieza L',
    sec02Title: '02 / Medida Real',
    sec03QuickTitle: '03 / Ajustes Rápidos',
    quickAuto90: 'AUTO 90°',
    quickAutoCircle: 'AUTO CÍRCULO',
    quickArcsLines: 'ARCOS Y LÍNEAS (CURVAS CAD)',
    lblFidelity: 'Fidelidad',
    lblMinAngle: 'Ángulo mín. curva',
    lblClosing: 'Cerrar líneas (tol.)',
    cpToolsLabel: 'PUNTOS (SELECCIONA + SUPR PARA BORRAR)',
    btnAddPoint: '+ Añadir punto',
    btnDeleteKey: 'Borrar (Supr)',
    hintAddPoint: 'Haz clic sobre cualquier borde para añadir un punto de control',
    hintDelPoint: 'Haz clic sobre cualquier punto de control para eliminarlo',
    scaleUncalibrated: 'SIN ESCALA',
    scaleCalibrated: 'CALIBRADO',
    calibHintSimple: 'Toca un lado en el dibujo y escribe su medida (los fijados quedan en rojo):',
    calibClear: 'Quitar escala',
    calibRefDefault: 'Selecciona un lado en el dibujo',
    lblObjAngle: 'Ángulo objeto',
    btnApply: 'OK',
    dimShapes: 'piezas',
    advancedBarLabel: 'Más ajustes (foto, sensibilidad, CAD)',
    advModeTitle: 'MODO Y HERRAMIENTAS',
    advDetectTitle: 'DETECCIÓN AVANZADA',
    advCadTitle: 'CAD Y PLANOS',
    btnRedetect: 'Recalcular',
    lblSensitivity: 'Sensibilidad trazo',
    lblMinArea: 'Filtro ruido (área mín.)',
    chkAutoLevel: 'Auto-enderezar',
    chkInvert: 'Invertir B/N',
    chkShowMask: 'Ver máscara B/N',
    btnToggleHole: 'Pieza = Agujero',
    exportSpecEmpty: 'Sube una foto y pon 1 medida',
    btnDownloadDxfFull: 'DESCARGAR .DXF',
    toggleShapes: 'FORMAS',
    toggleMask: 'MÁSCARA',
    toggleMeasure: 'MEDIDA',
    perspInstructions: 'Arrastra las 4 esquinas y pulsa Aplicar',
    btnApplyPersp: 'APLICAR',
    btnResetPersp: 'RESTAURAR',
    btnCancel: 'CANCELAR',
    emptyPromptTitle: 'Sube una foto o dibujo',
    emptyPromptDesc: 'Reconoce cuadrados, polígonos y curvas. Pon una medida y descarga tu DXF.',
    btnChooseImage: 'SUBIR FOTO',
    btnTrySample: 'VER EJEMPLO',
    layerExt: 'CONTORNO',
    layerHoles: 'AGUJEROS',
    layerDims: 'COTAS',
    planModalTitle: 'PLANO TÉCNICO Y LISTA DE PIEZAS (MM)',
    btnSavePdf: 'GUARDAR PDF',
    btnClose: 'CERRAR',
    dxfModalTitle: 'INSPECTOR Y VERIFICADOR .DXF (1:1 MM)',
    btnOpenExistingDxf: 'ABRIR .DXF EXTERNO',
    dxfSettingsTitle: '01 // OPCIONES DE EXPORTACIÓN CAD',
    lblEntityType: 'Entidad CAD',
    lblOriginMode: 'Origen (0, 0)',
    chkDxfLabels: 'Incluir textos de medidas en capa 04_PART_LABELS',
    chkDxfBoard: 'Incluir marco tablero 2440 × 1220 mm (00_STOCK_BOARD)',
    dxfSummaryTitle: '02 // RESUMEN DE ENTIDADES DXF',
    btnCopyDxf: 'COPIAR CÓDIGO DXF',
    dxfRawTitle: 'VISTA PREVIA ASCII .DXF ($INSUNITS = 4 MM)',
    btnPanMove: 'MOVER',
    optPolyline: 'POLYLINE cerrada (Rhino / VCarve / AutoCAD)',
    optLine: 'LINE (Compatibilidad universal CNC)',
    optOriginBL: 'Esquina inferior izquierda (0, 0)',
    optOriginCenter: 'Centrado en (0, 0)',
    wordSide: 'lado',
    wordArc: 'arco',
    wordPoint: 'punto',
    wordArcs: 'arcos',
    wordLines: 'líneas',
    badgeScale1to1: 'ESCALA 1:1 MM',
    badgeUnscaledPx: 'SIN CALIBRAR (PX)',
    kinds: {
      square: 'CUADRADO',
      rectangle: 'RECTÁNGULO',
      circle: 'CÍRCULO',
      triangle: 'TRIÁNGULO',
      quad: 'TRAPECIO',
      pentagon: 'PENTÁGONO',
      hexagon: 'HEXÁGONO',
      octagon: 'OCTÓGONO',
      lshape: 'PIEZA L',
      orthoPoly: 'POLÍGONO 90°',
      polygon: 'POLÍGONO'
    },
    toastCalibrated: 'Escala inicial fijada',
    toastSideFixed: 'Segmento fijado en rojo',
    toastDxfSaved: 'DXF descargado (1:1 mm)',
    toastCopied: 'Código DXF copiado',
    toastNoShapes: 'No hay formas activas para exportar',
    toastDxfLoaded: 'DXF cargado en el visor',
    toastPerspApplied: 'Perspectiva corregida',
    toastShapeDeleted: 'Pieza eliminada (Ctrl+Z para deshacer)',
    toastPointAdded: 'Punto de control añadido',
    toastPointDeleted: 'Punto de control eliminado',
    toastMinPoints: 'Un polígono necesita al menos 3 puntos',
    toastAngleFixed: 'Ángulo fijado',
    toastShared: 'Archivo compartido',
    toastShareFallback: 'Archivo .DXF guardado',
    toastUndo: 'Cambio deshecho'
  },
  en: {
    subtitle: 'DRAWING TO DXF · HERSOEWOODX',
    step1: 'Photo',
    step2: 'Size',
    step3: 'DXF',
    btnAdvanced: 'SETTINGS',
    tabSketch: 'Sketch / Lines',
    tabSolid: 'Solid / Cutout',
    tabRuler: '2-Point Ruler',
    tabPerspective: 'Straighten Photo',
    btnPlanPdf: 'Plan / PDF',
    btnInspectDxf: 'View / Open DXF',
    btnDownloadDxf: 'DOWNLOAD .DXF',
    btnShareDxf: 'SHARE',
    btnShareDxfFull: 'SHARE',
    mobSettingsTitle: 'SETTINGS',
    mobBtnUpload: 'PHOTO',
    mobBtnShare: 'SHARE',
    expModalTitle: 'SHARE / EXPORT .DXF',
    expOtherAppsTitle: 'SHARE TO AN APP...',
    expOtherAppsSub: 'Choose any app on your device to send the file',
    expSaveDxfTitle: 'SAVE .DXF FILE',
    expSaveDxfSub: 'Choose folder or save to Files / Downloads',
    expPdfTitle: 'SAVE .PDF PLAN',
    expPdfSub: 'Dimensioned technical plan ready to print or save',
    sec01Title: '01 / Upload Drawing',
    btnReset: 'Reset all',
    uploadTitle: 'UPLOAD OR TAKE PHOTO',
    uploadSub: 'Click, drag & drop an image, or paste (Ctrl+V)',
    samplesLabel: 'Samples:',
    sampleSquare: 'Square',
    samplePolygons: 'Polygons',
    sampleLShape: 'L-Piece',
    sec02Title: '02 / Real Size',
    sec03QuickTitle: '03 / Quick Settings',
    quickAuto90: 'AUTO 90°',
    quickAutoCircle: 'AUTO CIRCLE',
    quickArcsLines: 'ARCS & LINES (CAD CURVES)',
    lblFidelity: 'Fidelity',
    lblMinAngle: 'Min curve angle',
    lblClosing: 'Close lines (tol.)',
    cpToolsLabel: 'POINTS (SELECT + DEL TO DELETE)',
    btnAddPoint: '+ Add point',
    btnDeleteKey: 'Delete (Del)',
    hintAddPoint: 'Click on any edge to insert a new control point',
    hintDelPoint: 'Click on any control point to remove it',
    scaleUncalibrated: 'UNSCALED',
    scaleCalibrated: 'SCALED',
    calibHintSimple: 'Tap a side on the drawing and enter its size (fixed sides turn red):',
    calibClear: 'Clear scale',
    calibRefDefault: 'Tap a side on the drawing',
    lblObjAngle: 'Object angle',
    btnApply: 'OK',
    dimShapes: 'pieces',
    advancedBarLabel: 'More settings (photo, sensitivity, CAD)',
    advModeTitle: 'MODE & TOOLS',
    advDetectTitle: 'ADVANCED DETECTION',
    advCadTitle: 'CAD & PLANS',
    btnRedetect: 'Re-detect',
    lblSensitivity: 'Stroke sensitivity',
    lblMinArea: 'Noise filter (min area)',
    chkAutoLevel: 'Auto-level',
    chkInvert: 'Invert B/W',
    chkShowMask: 'Show B/W mask',
    btnToggleHole: 'Piece = Hole',
    exportSpecEmpty: 'Upload a photo and enter 1 size',
    btnDownloadDxfFull: 'DOWNLOAD .DXF',
    toggleShapes: 'SHAPES',
    toggleMask: 'MASK',
    toggleMeasure: 'MEASURE',
    perspInstructions: 'Drag the 4 corners and click Apply',
    btnApplyPersp: 'APPLY',
    btnResetPersp: 'RESTORE',
    btnCancel: 'CANCEL',
    emptyPromptTitle: 'Upload a photo or drawing',
    emptyPromptDesc: 'Detects squares, polygons, and curves. Set a dimension and export 1:1 DXF.',
    btnChooseImage: 'UPLOAD PHOTO',
    btnTrySample: 'VIEW SAMPLE',
    layerExt: 'EXTERIOR',
    layerHoles: 'HOLES',
    layerDims: 'DIMS',
    planModalTitle: 'TECHNICAL PLAN & CUT SCHEDULE (MM)',
    btnSavePdf: 'SAVE PDF',
    btnClose: 'CLOSE',
    dxfModalTitle: '.DXF INSPECTOR & VERIFIER (1:1 MM)',
    btnOpenExistingDxf: 'OPEN EXTERNAL .DXF',
    dxfSettingsTitle: '01 // CAD EXPORT SETTINGS',
    lblEntityType: 'CAD Entity',
    lblOriginMode: 'Origin (0, 0)',
    chkDxfLabels: 'Include dimension labels on layer 04_PART_LABELS',
    chkDxfBoard: 'Include 2440 × 1220 mm stock board frame (00_STOCK_BOARD)',
    dxfSummaryTitle: '02 // DXF ENTITY SUMMARY',
    btnCopyDxf: 'COPY DXF CODE',
    dxfRawTitle: 'ASCII .DXF PREVIEW ($INSUNITS = 4 MM)',
    btnPanMove: 'MOVE',
    optPolyline: 'Closed POLYLINE (Rhino / VCarve / AutoCAD)',
    optLine: 'LINE (Universal CNC compatibility)',
    optOriginBL: 'Bottom-left corner (0, 0)',
    optOriginCenter: 'Centered at (0, 0)',
    wordSide: 'side',
    wordArc: 'arc',
    wordPoint: 'point',
    wordArcs: 'arcs',
    wordLines: 'lines',
    badgeScale1to1: '1:1 SCALE (MM)',
    badgeUnscaledPx: 'UNSCALED (PX)',
    kinds: {
      square: 'SQUARE',
      rectangle: 'RECTANGLE',
      circle: 'CIRCLE',
      triangle: 'TRIANGLE',
      quad: 'TRAPEZOID',
      pentagon: 'PENTAGON',
      hexagon: 'HEXAGON',
      octagon: 'OCTAGON',
      lshape: 'L-SHAPE',
      orthoPoly: '90° POLY',
      polygon: 'POLYGON'
    },
    toastCalibrated: 'Base scale locked',
    toastSideFixed: 'Segment locked in red',
    toastDxfSaved: 'DXF downloaded (1:1 mm)',
    toastCopied: 'DXF code copied',
    toastNoShapes: 'No active shapes to export',
    toastDxfLoaded: 'DXF loaded in viewer',
    toastPerspApplied: 'Perspective straightened',
    toastShapeDeleted: 'Shape deleted (Ctrl+Z to undo)',
    toastPointAdded: 'Control point added',
    toastPointDeleted: 'Control point removed',
    toastMinPoints: 'A polygon needs at least 3 points',
    toastAngleFixed: 'Angle locked',
    toastShared: 'File shared',
    toastShareFallback: '.DXF file saved',
    toastUndo: 'Undone'
  },
  nl: {
    subtitle: 'DRAWING TO DXF · HERSOEWOODX',
    step1: 'Foto',
    step2: 'Maat',
    step3: 'DXF',
    btnAdvanced: 'OPTIES',
    tabSketch: 'Schets / Lijnen',
    tabSolid: 'Silhouet / Paneel',
    tabRuler: '2-Punts Liniaal',
    tabPerspective: 'Foto Rechttrekken',
    btnPlanPdf: 'Plan / PDF',
    btnInspectDxf: 'Bekijk / Open DXF',
    btnDownloadDxf: 'DOWNLOAD .DXF',
    btnShareDxf: 'SHARE',
    btnShareDxfFull: 'SHARE',
    mobSettingsTitle: 'OPTIES',
    mobBtnUpload: 'FOTO',
    mobBtnShare: 'SHARE',
    expModalTitle: 'SHARE / EXPORT .DXF',
    expOtherAppsTitle: 'DEEL NAAR EEN APP...',
    expOtherAppsSub: 'Kies een app op uw apparaat om te delen',
    expSaveDxfTitle: 'BEWAAR .DXF BESTAND',
    expSaveDxfSub: 'Kies map of sla op in Bestanden / Downloads',
    expPdfTitle: 'BEWAAR .PDF PLAN',
    expPdfSub: 'Technisch plan klaar om op te slaan als PDF',
    sec01Title: '01 / Tekening Uploaden',
    btnReset: 'Alles resetten',
    uploadTitle: 'FOTO UPLOADEN OF MAKEN',
    uploadSub: 'Klik, sleep een beeld of plak (Ctrl+V)',
    samplesLabel: 'Voorbeelden:',
    sampleSquare: 'Vierkant',
    samplePolygons: 'Polygonen',
    sampleLShape: 'L-Vorm',
    sec02Title: '02 / Echte Maat',
    sec03QuickTitle: '03 / Snelle Instellingen',
    quickAuto90: 'AUTO 90°',
    quickAutoCircle: 'AUTO CIRKEL',
    quickArcsLines: 'BOGEN & LIJNEN (CAD CURVES)',
    lblFidelity: 'Nauwkeurigheid',
    lblMinAngle: 'Min. bochthoek',
    lblClosing: 'Lijnen sluiten (tol.)',
    cpToolsLabel: 'PUNTEN (SELECTEER + DEL OM TE WISSEN)',
    btnAddPoint: '+ Punt toevoegen',
    btnDeleteKey: 'Wissen (Del)',
    hintAddPoint: 'Klik op een zijde om een punt toe te voegen',
    hintDelPoint: 'Klik op een controlepunt om het te verwijderen',
    scaleUncalibrated: 'ONGESCHAALD',
    scaleCalibrated: 'GESCHAALD',
    calibHintSimple: 'Tik op een zijde en typ de maat (vaste zijden worden rood):',
    calibClear: 'Schaal wissen',
    calibRefDefault: 'Tik op een zijde in de tekening',
    lblObjAngle: 'Objecthoek',
    btnApply: 'OK',
    dimShapes: 'vormen',
    advancedBarLabel: 'Meer opties (foto, gevoeligheid, CAD)',
    advModeTitle: 'MODUS & GEREEDSCHAP',
    advDetectTitle: 'GEAVANCEERDE DETECTIE',
    advCadTitle: 'CAD & PLANNEN',
    btnRedetect: 'Herbereken',
    lblSensitivity: 'Lijngevoeligheid',
    lblMinArea: 'Ruisfilter (min. opp.)',
    chkAutoLevel: 'Auto-uitlijnen',
    chkInvert: 'Omkeren Z/W',
    chkShowMask: 'Toon Z/W masker',
    btnToggleHole: 'Vorm = Gat',
    exportSpecEmpty: 'Upload een foto en vul 1 maat in',
    btnDownloadDxfFull: 'DOWNLOAD .DXF',
    toggleShapes: 'VORMEN',
    toggleMask: 'MASKER',
    toggleMeasure: 'MAAT',
    perspInstructions: 'Sleep de 4 hoeken en klik Toepassen',
    btnApplyPersp: 'TOEPASSEN',
    btnResetPersp: 'HERSTELLEN',
    btnCancel: 'ANNULEREN',
    emptyPromptTitle: 'Upload een foto of tekening',
    emptyPromptDesc: 'Herkent vierkanten, polygonen en bogen. Geef één maat op en download DXF.',
    btnChooseImage: 'FOTO UPLOADEN',
    btnTrySample: 'VOORBEELD',
    layerExt: 'BUITENLIJN',
    layerHoles: 'GATEN',
    layerDims: 'MATEN',
    planModalTitle: 'TECHNISCH PLAN & STUKLIJST (MM)',
    btnSavePdf: 'OPSLAAN PDF',
    btnClose: 'SLUITEN',
    dxfModalTitle: '.DXF INSPECTOR & CONTROLE (1:1 MM)',
    btnOpenExistingDxf: 'OPEN EXTERNE .DXF',
    dxfSettingsTitle: '01 // CAD EXPORT OPTIES',
    lblEntityType: 'CAD Entiteit',
    lblOriginMode: 'Oorsprong (0, 0)',
    chkDxfLabels: 'Maatlabels op laag 04_PART_LABELS',
    chkDxfBoard: 'Plaatkader 2440 × 1220 mm (00_STOCK_BOARD)',
    dxfSummaryTitle: '02 // DXF OVERZICHT',
    btnCopyDxf: 'KOPIEER DXF CODE',
    dxfRawTitle: 'ASCII .DXF VOORBEELD ($INSUNITS = 4 MM)',
    btnPanMove: 'SLEEP',
    optPolyline: 'Gesloten POLYLINE (Rhino / VCarve / AutoCAD)',
    optLine: 'LINE (Universele CNC-compatibiliteit)',
    optOriginBL: 'Linkeronderhoek (0, 0)',
    optOriginCenter: 'Gecentreerd op (0, 0)',
    wordSide: 'zijde',
    wordArc: 'boog',
    wordPoint: 'punt',
    wordArcs: 'bogen',
    wordLines: 'lijnen',
    badgeScale1to1: 'SCHAAL 1:1 MM',
    badgeUnscaledPx: 'ONGESCHAALD (PX)',
    kinds: {
      square: 'VIERKANT',
      rectangle: 'RECHTHOEK',
      circle: 'CIRKEL',
      triangle: 'DRIEHOEK',
      quad: 'TRAPEZIUM',
      pentagon: 'VIJFHOEK',
      hexagon: 'ZESHOEK',
      octagon: 'ACHTHOEK',
      lshape: 'L-VORM',
      orthoPoly: '90° POLY',
      polygon: 'POLYGOON'
    },
    toastCalibrated: 'Basisschaal ingesteld',
    toastSideFixed: 'Segment rood vastgezet',
    toastDxfSaved: 'DXF gedownload (1:1 mm)',
    toastCopied: 'DXF code gekopieerd',
    toastNoShapes: 'Geen actieve vormen om te exporteren',
    toastDxfLoaded: 'DXF geladen in viewer',
    toastPerspApplied: 'Perspectief gecorrigeerd',
    toastShapeDeleted: 'Vorm verwijderd (Ctrl+Z ongedaan)',
    toastPointAdded: 'Controlepunt toegevoegd',
    toastPointDeleted: 'Controlepunt verwijderd',
    toastMinPoints: 'Een polygoon heeft minimaal 3 punten nodig',
    toastAngleFixed: 'Hoek vastgezet',
    toastShared: 'Bestand gedeeld',
    toastShareFallback: '.DXF bestand opgeslagen',
    toastUndo: 'Ongedaan gemaakt'
  }
};

// ============================================================================
// 2. APPLICATION STATE
// ============================================================================
const state = {
  lang: 'en',
  imageName: '',
  rawSourceCanvas: null,
  workingCanvas: null,
  maskCanvas: null,

  // Quick & advanced detection parameters
  detectionMode: 'sketch',
  sensitivity: 14,
  closing: 2,
  fidelity: 5,
  minCurveAngleDeg: 10,
  minAreaPct: 0.15,
  rectify90: true,
  autoCircle: true,
  arcsAndLines: false,
  autoLevel: true,
  invert: false,

  // Active tool on left viewport: 'select' | 'ruler' | 'perspective' | 'addPoint' | 'delPoint'
  activeTool: 'select',

  // Shapes, selection, deleted-shape memory & control-point editing
  shapes: [],
  deletedRegions: [], // Keeps deleted objects deleted even when sliders/settings change!
  selectedShapeId: null,
  selectedVertexIdx: null,
  draggingVertex: null, // { shapeId, vertexIdx, moved }
  undoStack: [],

  // Calibration state
  calibrated: false,
  mmPerPx: 1,
  unit: 'mm',
  calibRef: null,
  rulerDraftP1: null,
  rulerMousePt: null,

  // Perspective corners
  perspCorners: null,
  draggingPerspIdx: -1,

  // Left viewport state
  showImgOverlay: true,
  showImgMask: false,
  showImgMeasure: true,
  imgZoom: 1,
  imgPan: [0, 0],
  imgPanMode: false,
  spacePanHeld: false,

  // Right DXF viewport state
  dxfLayerExt: true,
  dxfLayerHoles: true,
  dxfLayerDims: true,
  dxfLayerBoard: false,
  dxfShowGrid: true,
  dxfZoom: 1,
  dxfPan: [0, 0],
  dxfPanMode: false,

  // DXF export options
  dxfEntityType: 'POLYLINE',
  dxfOriginMode: 'bottomLeft',
  dxfIncludeLabels: true,
  dxfIncludeBoard: false,

  cadModel: null,
  advancedOpen: false,
  mobCleanCadMode: false,
  mobileSheetOpen: false
};

// ============================================================================
// 3. DOM REFERENCES
// ============================================================================
const els = {
  fileInputImage: document.getElementById('fileInputImage'),
  fileInputCamera: document.getElementById('fileInputCamera'),
  fileInputDxf: document.getElementById('fileInputDxf'),
  appSidebar: document.getElementById('appSidebar'),
  mobileSheetBackdrop: document.getElementById('mobileSheetBackdrop'),
  viewportsSection: document.getElementById('viewportsSection'),
  btnMobSettings: document.getElementById('btnMobSettings'),
  btnMobPhotoDot: document.getElementById('btnMobPhotoDot'),
  uploadDropzone: document.getElementById('uploadDropzone'),
  emptyStagePrompt: document.getElementById('emptyStagePrompt'),
  imageStageWrapper: document.getElementById('imageStageWrapper'),
  imageCanvas: document.getElementById('imageCanvas'),
  imageOverlaySvg: document.getElementById('imageOverlaySvg'),
  dxfStageWrapper: document.getElementById('dxfStageWrapper'),
  dxfViewerSvg: document.getElementById('dxfViewerSvg'),

  headerImageTitle: document.getElementById('headerImageTitle'),
  headerDxfTitle: document.getElementById('headerDxfTitle'),
  scaleStatusPill: document.getElementById('scaleStatusPill'),
  calibRefInfo: document.getElementById('calibRefInfo'),
  inputRealMeasure: document.getElementById('inputRealMeasure'),
  selectUnit: document.getElementById('selectUnit'),
  sidebarExportSpec: document.getElementById('sidebarExportSpec'),

  // Quick settings
  btnQuickAuto90: document.getElementById('btnQuickAuto90'),
  btnQuickAutoCircle: document.getElementById('btnQuickAutoCircle'),
  btnQuickArcsLines: document.getElementById('btnQuickArcsLines'),
  sliderFidelity: document.getElementById('sliderFidelity'),
  valFidelity: document.getElementById('valFidelity'),
  sliderMinAngle: document.getElementById('sliderMinAngle'),
  valMinAngle: document.getElementById('valMinAngle'),
  sliderClosing: document.getElementById('sliderClosing'),
  valClosing: document.getElementById('valClosing'),
  btnToolAddPoint: document.getElementById('btnToolAddPoint'),
  btnDeleteSelected: document.getElementById('btnDeleteSelected'),
  toolModeBanner: document.getElementById('toolModeBanner'),
  toolModeText: document.getElementById('toolModeText'),

  // Advanced panel
  advancedPanel: document.getElementById('advancedPanel'),
  btnToggleAdvanced: document.getElementById('btnToggleAdvanced'),
  btnSidebarToggleAdvanced: document.getElementById('btnSidebarToggleAdvanced'),
  imgLayerToggles: document.getElementById('imgLayerToggles'),
  dxfLayerToggles: document.getElementById('dxfLayerToggles'),
  btnStepUpload: document.getElementById('btnStepUpload'),
  btnStepMeasure: document.getElementById('btnStepMeasure'),
  btnStepExport: document.getElementById('btnStepExport'),

  sliderSensitivity: document.getElementById('sliderSensitivity'),
  valSensitivity: document.getElementById('valSensitivity'),
  sliderMinArea: document.getElementById('sliderMinArea'),
  valMinArea: document.getElementById('valMinArea'),
  chkAutoLevel: document.getElementById('chkAutoLevel'),
  chkInvert: document.getElementById('chkInvert'),
  chkShowMask: document.getElementById('chkShowMask'),
  chkToggleHoleAdv: document.getElementById('chkToggleHoleAdv'),

  quickMeasurePopover: document.getElementById('quickMeasurePopover'),
  qmTitle: document.getElementById('qmTitle'),
  qmInput: document.getElementById('qmInput'),
  qmUnitSelect: document.getElementById('qmUnitSelect'),

  vertexAnglePopover: document.getElementById('vertexAnglePopover'),
  vaTitle: document.getElementById('vaTitle'),
  vaInput: document.getElementById('vaInput'),
  inputObjectAngle: document.getElementById('inputObjectAngle'),
  btnImgPanMode: document.getElementById('btnImgPanMode'),
  btnDxfPanMode: document.getElementById('btnDxfPanMode'),

  perspectiveBar: document.getElementById('perspectiveBar'),
  imgZoomBadge: document.getElementById('imgZoomBadge'),
  dxfZoomBadge: document.getElementById('dxfZoomBadge'),
  dxfOverlayBadge: document.getElementById('dxfOverlayBadge'),
  dxfOverlayDims: document.getElementById('dxfOverlayDims'),
  dxfPieceHud: document.getElementById('dxfPieceHud'),
  dxfHudColor: document.getElementById('dxfHudColor'),
  dxfHudTitle: document.getElementById('dxfHudTitle'),
  dxfHudDesc: document.getElementById('dxfHudDesc'),

  planModal: document.getElementById('planModal'),
  planSheet: document.getElementById('planSheet'),
  dxfModal: document.getElementById('dxfModal'),
  textareaDxfPreview: document.getElementById('textareaDxfPreview'),
  dxfByteSize: document.getElementById('dxfByteSize'),
  dxfSummaryCards: document.getElementById('dxfSummaryCards'),
  toastBanner: document.getElementById('toastBanner')
};

function t(key) {
  return (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || I18N.es[key] || key;
}

function kindLabel(kind) {
  return (I18N[state.lang] && I18N[state.lang].kinds && I18N[state.lang].kinds[kind]) || kind.toUpperCase();
}

let toastTimer = null;
function showToast(msg) {
  els.toastBanner.textContent = msg;
  els.toastBanner.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toastBanner.hidden = true;
  }, 2600);
}

function applyI18n() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const k = el.getAttribute('data-i18n');
    const val = t(k);
    if (val) el.textContent = val;
  });
  syncToolModeUI();
  updateAllViews();
}

// ============================================================================
// 4. PERSISTENT PRO / DEVELOPER SETTINGS (localStorage) & UNDO SNAPSHOTS
// ============================================================================
const SETTINGS_STORAGE_KEY = 'drawx_settings_v3';

function savePersistedSettings() {
  try {
    const payload = {
      lang: state.lang,
      detectionMode: state.detectionMode,
      sensitivity: state.sensitivity,
      closing: state.closing,
      fidelity: state.fidelity,
      minCurveAngleDeg: state.minCurveAngleDeg,
      minAreaPct: state.minAreaPct,
      rectify90: state.rectify90,
      autoCircle: state.autoCircle,
      arcsAndLines: state.arcsAndLines,
      autoLevel: state.autoLevel,
      invert: state.invert,
      unit: state.unit,
      dxfEntityType: state.dxfEntityType,
      dxfOriginMode: state.dxfOriginMode,
      dxfIncludeLabels: state.dxfIncludeLabels,
      dxfIncludeBoard: state.dxfIncludeBoard,
      dxfLayerExt: state.dxfLayerExt,
      dxfLayerHoles: state.dxfLayerHoles,
      dxfLayerDims: state.dxfLayerDims,
      dxfLayerBoard: state.dxfLayerBoard,
      dxfShowGrid: state.dxfShowGrid,
      advancedOpen: state.advancedOpen
    };
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota/privacy errors
  }
}

function loadPersistedSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return;

    if (['es', 'en', 'nl'].includes(saved.lang)) state.lang = saved.lang;
    if (['sketch', 'solid'].includes(saved.detectionMode)) state.detectionMode = saved.detectionMode;
    if (typeof saved.sensitivity === 'number') state.sensitivity = saved.sensitivity;
    if (typeof saved.closing === 'number') state.closing = saved.closing;
    if (typeof saved.fidelity === 'number') state.fidelity = Math.max(1, Math.min(10, saved.fidelity));
    if (typeof saved.minCurveAngleDeg === 'number') state.minCurveAngleDeg = saved.minCurveAngleDeg;
    if (typeof saved.minAreaPct === 'number') state.minAreaPct = saved.minAreaPct;
    if (typeof saved.rectify90 === 'boolean') state.rectify90 = saved.rectify90;
    if (typeof saved.autoCircle === 'boolean') state.autoCircle = saved.autoCircle;
    if (typeof saved.arcsAndLines === 'boolean') state.arcsAndLines = saved.arcsAndLines;
    if (typeof saved.autoLevel === 'boolean') state.autoLevel = saved.autoLevel;
    if (typeof saved.invert === 'boolean') state.invert = saved.invert;
    if (['mm', 'cm', 'm'].includes(saved.unit)) state.unit = saved.unit;
    if (['POLYLINE', 'LINE'].includes(saved.dxfEntityType)) state.dxfEntityType = saved.dxfEntityType;
    if (['bottomLeft', 'center'].includes(saved.dxfOriginMode)) state.dxfOriginMode = saved.dxfOriginMode;
    if (typeof saved.dxfIncludeLabels === 'boolean') state.dxfIncludeLabels = saved.dxfIncludeLabels;
    if (typeof saved.dxfIncludeBoard === 'boolean') state.dxfIncludeBoard = saved.dxfIncludeBoard;
    if (typeof saved.dxfLayerExt === 'boolean') state.dxfLayerExt = saved.dxfLayerExt;
    if (typeof saved.dxfLayerHoles === 'boolean') state.dxfLayerHoles = saved.dxfLayerHoles;
    if (typeof saved.dxfLayerDims === 'boolean') state.dxfLayerDims = saved.dxfLayerDims;
    if (typeof saved.dxfLayerBoard === 'boolean') state.dxfLayerBoard = saved.dxfLayerBoard;
    if (typeof saved.dxfShowGrid === 'boolean') state.dxfShowGrid = saved.dxfShowGrid;
    if (typeof saved.advancedOpen === 'boolean') state.advancedOpen = saved.advancedOpen;

    // Sync UI controls with restored settings
    document.querySelectorAll('.lang-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-lang') === state.lang);
    });
    els.sliderSensitivity.value = String(state.sensitivity);
    els.valSensitivity.textContent = String(state.sensitivity);
    els.sliderClosing.value = String(state.closing);
    els.valClosing.textContent = `${state.closing} px`;
    els.sliderFidelity.value = String(state.fidelity);
    els.valFidelity.textContent = `${state.fidelity} / 10`;
    els.sliderMinAngle.value = String(state.minCurveAngleDeg);
    els.valMinAngle.textContent = `${state.minCurveAngleDeg}°`;
    els.sliderMinArea.value = String(state.minAreaPct);
    els.valMinArea.textContent = `${state.minAreaPct.toFixed(2)}%`;
    els.chkAutoLevel.checked = state.autoLevel;
    els.chkInvert.checked = state.invert;
    els.selectUnit.value = state.unit;
    if (els.qmUnitSelect) els.qmUnitSelect.value = state.unit;
    document.getElementById('selectDxfEntityType').value = state.dxfEntityType;
    document.getElementById('selectDxfOrigin').value = state.dxfOriginMode;
    document.getElementById('chkDxfIncludeLabels').checked = state.dxfIncludeLabels;
    document.getElementById('chkDxfIncludeBoard').checked = state.dxfIncludeBoard;
    document.getElementById('btnDxfLayerExt').classList.toggle('active', state.dxfLayerExt);
    document.getElementById('btnDxfLayerHoles').classList.toggle('active', state.dxfLayerHoles);
    document.getElementById('btnDxfLayerDims').classList.toggle('active', state.dxfLayerDims);
    document.getElementById('btnDxfLayerBoard').classList.toggle('active', state.dxfLayerBoard);
    document.getElementById('btnDxfToggleGrid').classList.toggle('active', state.dxfShowGrid);
    setAdvancedOpen(state.advancedOpen, false);
  } catch {
    // Ignore malformed storage
  }
}

function pushUndoSnapshot() {
  const snap = JSON.stringify({
    shapes: state.shapes,
    deletedRegions: state.deletedRegions,
    selectedShapeId: state.selectedShapeId,
    calibrated: state.calibrated,
    mmPerPx: state.mmPerPx
  });
  state.undoStack.push(snap);
  if (state.undoStack.length > 30) state.undoStack.shift();
}

function undoLastEdit() {
  if (state.undoStack.length === 0) return;
  const snap = JSON.parse(state.undoStack.pop());
  state.shapes = snap.shapes;
  state.deletedRegions = snap.deletedRegions || [];
  state.selectedShapeId = snap.selectedShapeId;
  state.selectedVertexIdx = null;
  state.calibrated = snap.calibrated;
  state.mmPerPx = snap.mmPerPx;
  state.calibRef = null;
  updateAllViews();
  showToast(t('toastUndo'));
}

// ============================================================================
// 5. IMAGE LOADING & SAMPLE LOADING
// ============================================================================
function loadCanvasAsSource(canvas, name = 'dibujo.png', autoCalibDemo = null) {
  state.rawSourceCanvas = canvas;
  state.workingCanvas = canvas;
  state.imageName = name;
  state.imgZoom = 1;
  state.imgPan = [0, 0];
  state.dxfZoom = 1;
  state.dxfPan = [0, 0];
  state.activeTool = 'select';
  state.selectedVertexIdx = null;
  state.calibRef = null;
  state.calibrated = false;
  state.mmPerPx = 1;
  state.rulerDraftP1 = null;
  state.perspCorners = null;
  state.deletedRegions = [];
  state.undoStack = [];
  els.emptyStagePrompt.hidden = true;
  els.perspectiveBar.hidden = true;
  els.quickMeasurePopover.hidden = true;

  runDetection();

  if (autoCalibDemo && state.shapes.length > 0) {
    const primary = state.shapes.find((s) => !s.isHole) || state.shapes[0];
    state.selectedShapeId = primary.id;
    selectEdgeCalibrationForShape(primary, 0, false);
    if (state.calibRef && state.calibRef.pxLen > 0) {
      const displayVal = autoCalibDemo.mm / unitToMmFactor(state.unit);
      els.inputRealMeasure.value = String(Number(displayVal.toFixed(2)));
      state.mmPerPx = autoCalibDemo.mm / state.calibRef.pxLen;
      state.calibrated = true;
      ensureLockedAxes(primary);
      if (['square', 'rectangle'].includes(primary.kind)) {
        primary.lockedAxes.w = true;
      } else {
        primary.lockedAxes.edges[0] = true;
      }
    }
    updateAllViews();
  }
}

function handleImageFile(file) {
  if (!file || !file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1800;
      const sc = Math.min(1, maxDim / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * sc);
      c.height = Math.round(img.height * sc);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      loadCanvasAsSource(c, file.name, null);
      document.querySelectorAll('[data-sample]').forEach((b) => b.classList.remove('active'));
      setMobileSheetOpen(false);
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function loadSample(sampleId) {
  document.querySelectorAll('[data-sample]').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-sample') === sampleId);
  });
  const canvas = createSampleSketchCanvas(sampleId);
  const demoDefaults = {
    squareHole: { name: 'sample-square-hole.png', mm: 600 },
    polygons: { name: 'sample-polygons.png', mm: 450 },
    lshape: { name: 'sample-l-piece-holes.png', mm: 400 }
  };
  const cfg = demoDefaults[sampleId] || demoDefaults.squareHole;
  syncToolModeUI();
  loadCanvasAsSource(canvas, cfg.name, cfg);
}

// ============================================================================
// 6. COMPUTER VISION DETECTION TRIGGER
// ============================================================================
function runDetection() {
  if (!state.workingCanvas) return;
  const prevRef = state.calibRef;
  const res = detectShapesFromCanvas(state.workingCanvas, {
    mode: state.detectionMode,
    sensitivity: state.sensitivity,
    closing: state.closing,
    // Higher Fidelity (10) -> low tolerance (more curve control points); Lower Fidelity (1) -> high tolerance (corners only)
    tolerance: 1 + ((10 - state.fidelity) / 9) * 11,
    minCurveAngleDeg: state.minCurveAngleDeg,
    minAreaPct: state.minAreaPct,
    rectify90: state.rectify90,
    autoCircle: state.autoCircle,
    arcsAndLines: state.arcsAndLines,
    autoLevel: state.autoLevel,
    invert: state.invert
  });

  state.shapes = res.shapes;
  state.maskCanvas = res.maskCanvas;
  state.selectedVertexIdx = null;

  // Keep previously deleted objects deleted even after tweaking sliders/toggles!
  if (state.deletedRegions.length > 0) {
    for (const s of state.shapes) {
      const diag = Math.hypot(s.obbWPx || 0, s.obbHPx || 0);
      const matchedDeleted = state.deletedRegions.some((reg) => {
        const dist = Math.hypot(s.centroidPx[0] - reg.centroidPx[0], s.centroidPx[1] - reg.centroidPx[1]);
        const maxDist = Math.max(26, Math.max(diag, reg.diagPx) * 0.35);
        const areaRatio = s.areaPx / Math.max(1, reg.areaPx);
        return dist <= maxDist && areaRatio >= 0.2 && areaRatio <= 5.0;
      });
      if (matchedDeleted) s.excluded = true;
    }
  }

  const activeShapes = state.shapes.filter((s) => !s.excluded);
  if (activeShapes.length > 0) {
    const stillExists = activeShapes.some((s) => s.id === state.selectedShapeId);
    if (!stillExists) {
      state.selectedShapeId = activeShapes[0].id;
    }
    if (prevRef && prevRef.type === 'ruler') {
      state.calibRef = prevRef;
    } else if (!state.calibrated) {
      selectEdgeCalibrationForShape(activeShapes[0], 0, false);
    } else {
      const sel = activeShapes.find((s) => s.id === state.selectedShapeId) || activeShapes[0];
      selectEdgeCalibrationForShape(sel, 0, false);
    }
  } else {
    state.selectedShapeId = null;
    state.calibRef = null;
  }

  updateAllViews();
}

// ============================================================================
// 7. CALIBRATION & INDEPENDENT RED-LOCKED SEGMENT EDITING
// ============================================================================
function unitToMmFactor(unit) {
  if (unit === 'cm') return 10;
  if (unit === 'm') return 1000;
  return 1;
}

function ensureLockedAxes(shape) {
  if (!shape.lockedAxes) {
    shape.lockedAxes = { w: false, h: false, d: false, edges: {}, angles: {} };
  }
  if (!shape.lockedAxes.angles) shape.lockedAxes.angles = {};
  return shape.lockedAxes;
}

function recomputeShapeMetrics(shape) {
  if (shape.circlePx) {
    shape.obbWPx = shape.circlePx.r * 2;
    shape.obbHPx = shape.circlePx.r * 2;
    shape.areaPx = Math.PI * shape.circlePx.r * shape.circlePx.r;
    shape.centroidPx = [shape.circlePx.cx, shape.circlePx.cy];
    return;
  }
  const pts = shape.pointsPx;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of pts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  shape.obbWPx = maxX - minX;
  shape.obbHPx = maxY - minY;
  shape.areaPx = polygonArea(pts);
  shape.centroidPx = polygonCentroid(pts);

  // Update kind cleanly if vertex count changed via add/remove control point
  const n = pts.length;
  if (n === 3) shape.kind = 'triangle';
  else if (n === 5) shape.kind = 'pentagon';
  else if (n === 6 && shape.kind !== 'lshape') shape.kind = 'hexagon';
  else if (n === 8) shape.kind = 'octagon';
  else if (n !== 4 && shape.kind !== 'lshape' && shape.kind !== 'orthoPoly') shape.kind = 'polygon';
}

function rebuildArcSegmentFromEndpoints(sg, p1, p2) {
  const next = { ...sg, p1: [...p1], p2: [...p2] };
  if (sg.type !== 'arc' || !sg.bulgeScreen || Math.abs(sg.bulgeScreen) < 1e-4) {
    next.type = 'line';
    next.bulgeScreen = 0;
    return next;
  }
  const dx = p2[0] - p1[0];
  const dy = p2[1] - p1[1];
  const L = Math.hypot(dx, dy);
  if (L < 1e-4) {
    next.type = 'line';
    next.bulgeScreen = 0;
    return next;
  }
  const b = sg.bulgeScreen;
  const sweepScreen = 4 * Math.atan(b);
  const sinHalf = Math.sin(Math.abs(sweepScreen) * 0.5);
  if (sinHalf < 1e-4) {
    next.type = 'line';
    next.bulgeScreen = 0;
    return next;
  }
  const r = L / (2 * sinHalf);
  // Signed offset along left normal (-dy/L, dx/L) in screen coords (+Y down)
  const ux = dx / L;
  const uy = dy / L;
  const nx = -uy;
  const ny = ux;
  const d = (L * 0.5) * ((1 - b * b) / (2 * b));
  next.cx = (p1[0] + p2[0]) * 0.5 + nx * d;
  next.cy = (p1[1] + p2[1]) * 0.5 + ny * d;
  next.r = r;
  next.sweepScreen = sweepScreen;
  next.largeArc = Math.abs(sweepScreen) > Math.PI ? 1 : 0;
  next.sweepFlag = sweepScreen >= 0 ? 1 : 0;
  return next;
}

function syncShapeSegmentsFromPoints(shape) {
  if (!shape || !shape.segmentsPx || shape.segmentsPx.length !== shape.pointsPx.length) return;
  const n = shape.pointsPx.length;
  for (let i = 0; i < n; i++) {
    const p1 = shape.pointsPx[i];
    const p2 = shape.pointsPx[(i + 1) % n];
    shape.segmentsPx[i] = rebuildArcSegmentFromEndpoints(shape.segmentsPx[i], p1, p2);
  }
}

function selectEdgeCalibrationForShape(shape, edgeIdx = 0, openPopover = true) {
  if (!shape) return;
  if (shape.circlePx) {
    const { cx, cy, r } = shape.circlePx;
    state.calibRef = {
      type: 'circle',
      shapeId: shape.id,
      p1: [cx - r, cy],
      p2: [cx + r, cy],
      pxLen: r * 2,
      label: `${shape.index} · Ø`
    };
  } else if (shape.segmentsPx && shape.segmentsPx.length > 0) {
    const i = ((edgeIdx || 0) % shape.segmentsPx.length + shape.segmentsPx.length) % shape.segmentsPx.length;
    const sg = shape.segmentsPx[i];
    const a = sg.p1;
    const b = sg.p2;
    const len = Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1]));
    state.calibRef = {
      type: 'edge',
      shapeId: shape.id,
      edgeIdx: i,
      p1: a,
      p2: b,
      pxLen: len,
      label: `${shape.index} · ${sg.type === 'arc' ? t('wordArc') : t('wordSide')} ${i + 1}`
    };
  } else {
    const pts = shape.pointsPx;
    const i = edgeIdx % pts.length;
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    state.calibRef = {
      type: 'edge',
      shapeId: shape.id,
      edgeIdx: i,
      p1: a,
      p2: b,
      pxLen: len,
      label: `${shape.index} · ${t('wordSide')} ${i + 1}`
    };
  }

  if (state.calibrated && state.calibRef.pxLen > 0) {
    const currentVal = (state.calibRef.pxLen * state.mmPerPx) / unitToMmFactor(state.unit);
    els.inputRealMeasure.value = currentVal.toFixed(1).replace(/\.0$/, '');
  }

  if (openPopover) {
    showQuickMeasurePopoverAtImagePt([
      (state.calibRef.p1[0] + state.calibRef.p2[0]) * 0.5,
      (state.calibRef.p1[1] + state.calibRef.p2[1]) * 0.5
    ]);
  }
}

function scaleShapeToExactMm(shape, targetWMm, targetHMm) {
  if (!shape || targetWMm <= 0 || targetHMm <= 0) return;
  const scale = state.calibrated ? state.mmPerPx : 1;
  const targetWPx = targetWMm / scale;
  const targetHPx = targetHMm / scale;

  if (shape.circlePx) {
    const newR = (targetWPx + targetHPx) * 0.25;
    shape.circlePx.r = newR;
    shape.pointsPx = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      shape.pointsPx.push([shape.circlePx.cx + Math.cos(a) * newR, shape.circlePx.cy + Math.sin(a) * newR]);
    }
    recomputeShapeMetrics(shape);
    return;
  }

  const sx = targetWPx / Math.max(1, shape.obbWPx);
  const sy = targetHPx / Math.max(1, shape.obbHPx);
  const [cx, cy] = shape.centroidPx;
  const rad = ((shape.angleDeg || 0) * Math.PI) / 180;
  const c = Math.cos(-rad);
  const s = Math.sin(-rad);
  const c2 = Math.cos(rad);
  const s2 = Math.sin(rad);

  shape.pointsPx = shape.pointsPx.map(([x, y]) => {
    const dx = x - cx;
    const dy = y - cy;
    const lx = (dx * c - dy * s) * sx;
    const ly = (dx * s + dy * c) * sy;
    return [cx + lx * c2 - ly * s2, cy + lx * s2 + ly * c2];
  });
  syncShapeSegmentsFromPoints(shape);
  shape.obbWPx = targetWPx;
  shape.obbHPx = targetHPx;
  shape.areaPx = polygonArea(shape.pointsPx);
  shape.centroidPx = polygonCentroid(shape.pointsPx);

  if (shape.pointsPx.length === 4 && ['square', 'rectangle'].includes(shape.kind)) {
    const aspect = Math.min(targetWPx, targetHPx) / Math.max(targetWPx, targetHPx);
    shape.kind = aspect >= 0.95 ? 'square' : 'rectangle';
  }

  if (state.calibRef && state.calibRef.shapeId === shape.id && !shape.circlePx) {
    const ei = (state.calibRef.edgeIdx || 0) % shape.pointsPx.length;
    const a = shape.pointsPx[ei];
    const b = shape.pointsPx[(ei + 1) % shape.pointsPx.length];
    state.calibRef.p1 = a;
    state.calibRef.p2 = b;
    state.calibRef.pxLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
}

function setIndividualShapeEdgeLength(shape, edgeIdx, targetLenMm) {
  if (!shape || targetLenMm <= 0) return;
  pushUndoSnapshot();
  const locks = ensureLockedAxes(shape);
  const scale = state.calibrated ? state.mmPerPx : 1;

  if (shape.circlePx) {
    scaleShapeToExactMm(shape, targetLenMm, targetLenMm);
    locks.d = true;
    return;
  }

  if (shape.pointsPx.length === 4 && ['square', 'rectangle'].includes(shape.kind)) {
    const pts = shape.pointsPx;
    const i = edgeIdx % 4;
    const a = pts[i];
    const b = pts[(i + 1) % 4];
    const isHorizontal = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]);
    const currentWMm = shape.obbWPx * scale;
    const currentHMm = shape.obbHPx * scale;
    if (isHorizontal) {
      scaleShapeToExactMm(shape, targetLenMm, currentHMm);
      locks.w = true;
    } else {
      scaleShapeToExactMm(shape, currentWMm, targetLenMm);
      locks.h = true;
    }
    return;
  }

  // General polygon: adjust ONLY edge iA -> iB, NEVER moving a vertex shared with a locked adjacent edge
  const pts = shape.pointsPx;
  const n = pts.length;
  const iA = edgeIdx % n;
  const iB = (edgeIdx + 1) % n;
  const prevEdgeIdx = (iA - 1 + n) % n;
  const nextEdgeIdx = iB;
  const A = pts[iA];
  const B = pts[iB];
  const curLenPx = Math.hypot(B[0] - A[0], B[1] - A[1]);
  if (curLenPx < 1e-4) return;

  const targetLenPx = targetLenMm / scale;
  const ux = (B[0] - A[0]) / curLenPx;
  const uy = (B[1] - A[1]) / curLenPx;
  const dx = ux * (targetLenPx - curLenPx);
  const dy = uy * (targetLenPx - curLenPx);

  const prevLocked = Boolean(locks.edges && locks.edges[prevEdgeIdx]);
  const nextLocked = Boolean(locks.edges && locks.edges[nextEdgeIdx]);

  if (nextLocked && !prevLocked) {
    pts[iA] = [A[0] - dx, A[1] - dy];
    if ((shape.kind === 'lshape' || shape.kind === 'orthoPoly') && n >= 6) {
      const iPrev = prevEdgeIdx;
      const P = pts[iPrev];
      const vPrevX = P[0] - A[0];
      const vPrevY = P[1] - A[1];
      const vPrevLen = Math.hypot(vPrevX, vPrevY) || 1;
      const dot = Math.abs((ux * vPrevX + uy * vPrevY) / vPrevLen);
      const prevPrevIdx = (iPrev - 1 + n) % n;
      if (dot < 0.15 && !(locks.edges && locks.edges[prevPrevIdx])) {
        pts[iPrev] = [P[0] - dx, P[1] - dy];
      }
    }
  } else {
    pts[iB] = [B[0] + dx, B[1] + dy];
    if ((shape.kind === 'lshape' || shape.kind === 'orthoPoly') && n >= 6) {
      const iC = (iB + 1) % n;
      const C = pts[iC];
      const vNextX = C[0] - B[0];
      const vNextY = C[1] - B[1];
      const vNextLen = Math.hypot(vNextX, vNextY) || 1;
      const dot = Math.abs((ux * vNextX + uy * vNextY) / vNextLen);
      if (dot < 0.15 && !(locks.edges && locks.edges[(iB + 1) % n])) {
        pts[iC] = [C[0] + dx, C[1] + dy];
      }
    }
  }

  syncShapeSegmentsFromPoints(shape);
  recomputeShapeMetrics(shape);
  locks.edges[iA] = true;

  if (state.calibRef && state.calibRef.shapeId === shape.id) {
    state.calibRef.p1 = pts[iA];
    state.calibRef.p2 = pts[iB];
    state.calibRef.pxLen = Math.hypot(pts[iB][0] - pts[iA][0], pts[iB][1] - pts[iA][1]);
  }
}

function applyCalibrationFromValue(rawValue) {
  const val = parseFloat(rawValue);
  if (Number.isNaN(val) || val <= 0) return;

  if (!state.calibRef && state.shapes.length > 0) {
    const target = state.shapes.find((s) => s.id === state.selectedShapeId && !s.excluded) || state.shapes.find((s) => !s.excluded);
    if (target) selectEdgeCalibrationForShape(target, 0, false);
  }
  if (!state.calibRef || state.calibRef.pxLen < 1) return;

  const realMm = val * unitToMmFactor(state.unit);

  // First measurement (or 2-Point Ruler): establish global mm/px scale and lock this segment in RED
  if (!state.calibrated || state.calibRef.type === 'ruler') {
    pushUndoSnapshot();
    state.mmPerPx = realMm / state.calibRef.pxLen;
    state.calibrated = true;
    if (state.calibRef.shapeId) {
      const refShape = state.shapes.find((s) => s.id === state.calibRef.shapeId);
      if (refShape) {
        const locks = ensureLockedAxes(refShape);
        if (refShape.circlePx) {
          locks.d = true;
        } else if (['square', 'rectangle'].includes(refShape.kind)) {
          const isH = Math.abs(state.calibRef.p2[0] - state.calibRef.p1[0]) >= Math.abs(state.calibRef.p2[1] - state.calibRef.p1[1]);
          if (isH) locks.w = true;
          else locks.h = true;
        } else {
          locks.edges[state.calibRef.edgeIdx || 0] = true;
        }
      }
    }
    els.inputRealMeasure.value = String(val);
    els.quickMeasurePopover.hidden = true;
    showToast(`${t('toastCalibrated')}: ${realMm.toFixed(1)} mm`);
    updateAllViews();
    return;
  }

  // Subsequent measurement: adjust ONLY this segment (keeps previously fixed red segments locked!)
  if (state.calibRef.shapeId) {
    const targetShape = state.shapes.find((s) => s.id === state.calibRef.shapeId);
    if (targetShape) {
      setIndividualShapeEdgeLength(targetShape, state.calibRef.edgeIdx || 0, realMm);
      els.inputRealMeasure.value = String(val);
      els.quickMeasurePopover.hidden = true;
      showToast(`${t('toastSideFixed')}: ${realMm.toFixed(1)} mm`);
      updateAllViews();
    }
  }
}

// ============================================================================
// 8. CONTROL POINT EDITING (ADD, DELETE, DRAG) & SHAPE DELETION
// ============================================================================
function addControlPointOnEdge(shape, edgeIdx, imgClickPt = null) {
  if (!shape || shape.circlePx) return;
  pushUndoSnapshot();
  if (shape.segmentsPx) shape.segmentsPx = null;
  const pts = shape.pointsPx;
  const iA = edgeIdx % pts.length;
  const iB = (edgeIdx + 1) % pts.length;
  const A = pts[iA];
  const B = pts[iB];

  // Project click point onto segment A -> B (or use midpoint)
  let newPt = [(A[0] + B[0]) * 0.5, (A[1] + B[1]) * 0.5];
  if (imgClickPt) {
    const dx = B[0] - A[0];
    const dy = B[1] - A[1];
    const lenSq = dx * dx + dy * dy;
    if (lenSq > 1e-6) {
      const proj = Math.max(0.15, Math.min(0.85, ((imgClickPt[0] - A[0]) * dx + (imgClickPt[1] - A[1]) * dy) / lenSq));
      newPt = [A[0] + dx * proj, A[1] + dy * proj];
    }
  }

  pts.splice(iA + 1, 0, newPt);
  // Shift locked edge & angle indices cleanly after insertion
  if (shape.lockedAxes) {
    if (shape.lockedAxes.edges) {
      const updatedEdges = {};
      for (const [k, v] of Object.entries(shape.lockedAxes.edges)) {
        const idx = parseInt(k, 10);
        if (idx < iA) updatedEdges[idx] = v;
        else if (idx > iA) updatedEdges[idx + 1] = v;
      }
      shape.lockedAxes.edges = updatedEdges;
    }
    if (shape.lockedAxes.angles) {
      const updatedAngles = {};
      for (const [k, v] of Object.entries(shape.lockedAxes.angles)) {
        const idx = parseInt(k, 10);
        if (idx <= iA) updatedAngles[idx] = v;
        else updatedAngles[idx + 1] = v;
      }
      shape.lockedAxes.angles = updatedAngles;
    }
  }
  if (['square', 'rectangle'].includes(shape.kind)) {
    shape.kind = 'pentagon';
  }
  recomputeShapeMetrics(shape);
  state.selectedShapeId = shape.id;
  state.selectedVertexIdx = iA + 1;
  updateAllViews();
  showToast(t('toastPointAdded'));
}

function deleteControlPoint(shape, vertexIdx) {
  if (!shape || shape.circlePx) return;
  if (shape.pointsPx.length <= 3) {
    showToast(t('toastMinPoints'));
    return;
  }
  pushUndoSnapshot();
  if (shape.segmentsPx) shape.segmentsPx = null;
  shape.pointsPx.splice(vertexIdx, 1);
  // Remap locked edge & angle indices cleanly
  if (shape.lockedAxes) {
    if (shape.lockedAxes.edges) {
      const updatedEdges = {};
      for (const [k, v] of Object.entries(shape.lockedAxes.edges)) {
        const idx = parseInt(k, 10);
        if (idx < vertexIdx - 1) updatedEdges[idx] = v;
        else if (idx > vertexIdx) updatedEdges[idx - 1] = v;
      }
      shape.lockedAxes.edges = updatedEdges;
    }
    if (shape.lockedAxes.angles) {
      const updatedAngles = {};
      for (const [k, v] of Object.entries(shape.lockedAxes.angles)) {
        const idx = parseInt(k, 10);
        if (idx < vertexIdx) updatedAngles[idx] = v;
        else if (idx > vertexIdx) updatedAngles[idx - 1] = v;
      }
      shape.lockedAxes.angles = updatedAngles;
    }
  }
  if (['square', 'rectangle'].includes(shape.kind) && shape.pointsPx.length !== 4) {
    shape.kind = shape.pointsPx.length === 3 ? 'triangle' : 'polygon';
  }
  recomputeShapeMetrics(shape);
  state.selectedVertexIdx = null;
  els.vertexAnglePopover.hidden = true;
  if (state.calibRef && state.calibRef.shapeId === shape.id) {
    selectEdgeCalibrationForShape(shape, 0, false);
  }
  updateAllViews();
  showToast(t('toastPointDeleted'));
}

function deleteSelectedShape() {
  const shape = state.shapes.find((s) => s.id === state.selectedShapeId && !s.excluded);
  if (!shape) return;
  pushUndoSnapshot();
  shape.excluded = true;
  state.deletedRegions.push({
    centroidPx: [...shape.centroidPx],
    areaPx: shape.areaPx,
    diagPx: Math.hypot(shape.obbWPx || 0, shape.obbHPx || 0)
  });
  state.selectedVertexIdx = null;
  if (state.calibRef && state.calibRef.shapeId === shape.id) {
    state.calibRef = null;
  }
  const next = state.shapes.find((s) => !s.excluded);
  state.selectedShapeId = next ? next.id : null;
  els.quickMeasurePopover.hidden = true;
  els.vertexAnglePopover.hidden = true;
  updateAllViews();
  showToast(t('toastShapeDeleted'));
}

// Rotate an entire object around its centroid to an exact angle (degrees)
function rotateShapeToAngleDeg(shape, targetDeg) {
  if (!shape || shape.circlePx || Number.isNaN(targetDeg)) return;
  pushUndoSnapshot();
  const prevDeg = shape.angleDeg || 0;
  const deltaRad = ((targetDeg - prevDeg) * Math.PI) / 180;
  const cos = Math.cos(deltaRad);
  const sin = Math.sin(deltaRad);
  const [cx, cy] = shape.centroidPx;

  shape.pointsPx = shape.pointsPx.map(([x, y]) => {
    const dx = x - cx;
    const dy = y - cy;
    return [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos];
  });
  syncShapeSegmentsFromPoints(shape);
  shape.angleDeg = targetDeg;
  recomputeShapeMetrics(shape);
  if (state.calibRef && state.calibRef.shapeId === shape.id) {
    selectEdgeCalibrationForShape(shape, state.calibRef.edgeIdx || 0, false);
  }
  updateAllViews();
  showToast(`${t('toastAngleFixed')}: ${targetDeg}°`);
}

// Compute current interior angle (degrees) at a polygon vertex
function computeVertexAngleDeg(pts, vIdx) {
  const n = pts.length;
  const prev = pts[(vIdx - 1 + n) % n];
  const cur = pts[vIdx];
  const next = pts[(vIdx + 1) % n];
  const v1x = prev[0] - cur[0];
  const v1y = prev[1] - cur[1];
  const v2x = next[0] - cur[0];
  const v2y = next[1] - cur[1];
  const l1 = Math.hypot(v1x, v1y) || 1;
  const l2 = Math.hypot(v2x, v2y) || 1;
  const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
  return (Math.acos(dot) * 180) / Math.PI;
}

// Set exact corner angle at a polygon vertex by rotating the free adjacent edge around that vertex
function setVertexAngleDeg(shape, vIdx, targetDeg) {
  if (!shape || shape.circlePx || targetDeg <= 2 || targetDeg >= 358) return;
  pushUndoSnapshot();
  const pts = shape.pointsPx;
  const n = pts.length;
  const iPrev = (vIdx - 1 + n) % n;
  const iNext = (vIdx + 1) % n;
  const prev = pts[iPrev];
  const cur = pts[vIdx];
  const next = pts[iNext];

  const v1x = prev[0] - cur[0];
  const v1y = prev[1] - cur[1];
  const v2x = next[0] - cur[0];
  const v2y = next[1] - cur[1];
  const l2 = Math.hypot(v2x, v2y);
  if (l2 < 1e-4) return;

  // Determine signed rotation direction from v1 -> v2 so we preserve orientation (CW/CCW)
  const cross = v1x * v2y - v1y * v2x;
  const dirSign = cross >= 0 ? 1 : -1;
  const locks = ensureLockedAxes(shape);
  const prevEdgeLocked = Boolean(locks.edges && locks.edges[iPrev]);
  const nextEdgeLocked = Boolean(locks.edges && locks.edges[vIdx]);

  if (nextEdgeLocked && !prevEdgeLocked) {
    // Outgoing edge is locked in red -> rotate incoming edge around cur instead!
    const l1 = Math.hypot(v1x, v1y);
    if (l1 < 1e-4) return;
    const baseAngle2 = Math.atan2(v2y, v2x);
    const targetRad1 = baseAngle2 - dirSign * ((targetDeg * Math.PI) / 180);
    pts[iPrev] = [cur[0] + Math.cos(targetRad1) * l1, cur[1] + Math.sin(targetRad1) * l1];
  } else {
    const baseAngle = Math.atan2(v1y, v1x);
    const targetRad = baseAngle + dirSign * ((targetDeg * Math.PI) / 180);
    pts[iNext] = [cur[0] + Math.cos(targetRad) * l2, cur[1] + Math.sin(targetRad) * l2];
  }

  syncShapeSegmentsFromPoints(shape);
  locks.angles[vIdx] = targetDeg;
  if (['square', 'rectangle'].includes(shape.kind) && Math.abs(targetDeg - 90) > 1) {
    shape.kind = 'quad';
  }
  recomputeShapeMetrics(shape);
  if (state.calibRef && state.calibRef.shapeId === shape.id) {
    selectEdgeCalibrationForShape(shape, state.calibRef.edgeIdx || 0, false);
  }
  els.vertexAnglePopover.hidden = true;
  updateAllViews();
  showToast(`${t('toastAngleFixed')}: ${targetDeg}°`);
}

function showVertexAnglePopover(shape, vIdx) {
  if (!shape || shape.circlePx) return;
  const pt = shape.pointsPx[vIdx];
  if (!pt) return;
  const [sx, sy] = imgToScreen(pt[0], pt[1]);
  const wrap = els.imageStageWrapper;
  const pop = els.vertexAnglePopover;
  const deg = computeVertexAngleDeg(shape.pointsPx, vIdx);
  els.quickMeasurePopover.hidden = true;
  pop.hidden = false;
  els.vaTitle.textContent = `${shape.index} · ${t('wordPoint')} ${vIdx + 1} (${deg.toFixed(0)}°)`;
  els.vaInput.value = deg.toFixed(1).replace(/\.0$/, '');
  const popW = pop.offsetWidth || 265;
  const popH = pop.offsetHeight || 130;
  const left = Math.max(8, Math.min(wrap.clientWidth - popW - 8, sx - popW * 0.5));
  const top = Math.max(8, Math.min(wrap.clientHeight - popH - 8, sy - popH - 14));
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
}

// ============================================================================
// 9. LEFT VIEWPORT COORDINATE MAPPING & RENDERING (PHOTO + OVERLAY + VERTICES)
// ============================================================================
function getImageViewportTransform() {
  const wrap = els.imageStageWrapper;
  const cw = wrap.clientWidth || 600;
  const ch = wrap.clientHeight || 500;
  if (!state.workingCanvas) return { cw, ch, scale: 1, ox: 0, oy: 0 };
  const iw = state.workingCanvas.width;
  const ih = state.workingCanvas.height;
  const isPhoneUi = cw <= 980 || (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches);
  const pad = isPhoneUi ? 8 : 32;
  const fitScale = Math.max(0.05, Math.min((cw - pad) / iw, (ch - pad) / ih));
  const scale = fitScale * state.imgZoom;
  const ox = (cw - iw * scale) * 0.5 + state.imgPan[0];
  const oy = (ch - ih * scale) * 0.5 + state.imgPan[1];
  return { cw, ch, iw, ih, scale, ox, oy };
}

function imgToScreen(ix, iy) {
  const tr = getImageViewportTransform();
  return [tr.ox + ix * tr.scale, tr.oy + iy * tr.scale];
}

function screenToImg(sx, sy) {
  const tr = getImageViewportTransform();
  return [(sx - tr.ox) / tr.scale, (sy - tr.oy) / tr.scale];
}

function showQuickMeasurePopoverAtImagePt(imgPt) {
  if (!state.calibRef) return;
  const [sx, sy] = imgToScreen(imgPt[0], imgPt[1]);
  const wrap = els.imageStageWrapper;
  const pop = els.quickMeasurePopover;
  els.vertexAnglePopover.hidden = true;
  pop.hidden = false;
  els.qmTitle.textContent = state.calibRef.label;
  if (els.qmUnitSelect) els.qmUnitSelect.value = state.unit;

  const currentVal = state.calibrated
    ? ((state.calibRef.pxLen * state.mmPerPx) / unitToMmFactor(state.unit)).toFixed(1).replace(/\.0$/, '')
    : els.inputRealMeasure.value || '600';
  els.qmInput.value = currentVal;

  const popW = pop.offsetWidth || 265;
  const popH = pop.offsetHeight || 100;
  const left = Math.max(8, Math.min(wrap.clientWidth - popW - 8, sx - popW * 0.5));
  const top = Math.max(8, Math.min(wrap.clientHeight - popH - 8, sy - popH - 12));
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
  setTimeout(() => {
    els.qmInput.focus();
    els.qmInput.select();
  }, 20);
}

function renderLeftImageCanvasAndOverlay() {
  const canvas = els.imageCanvas;
  const svg = els.imageOverlaySvg;
  const tr = getImageViewportTransform();

  const dpr = window.devicePixelRatio || 1;
  const targetW = Math.max(1, Math.round(tr.cw * dpr));
  const targetH = Math.max(1, Math.round(tr.ch * dpr));
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, tr.cw, tr.ch);

  svg.setAttribute('viewBox', `0 0 ${tr.cw} ${tr.ch}`);
  els.imgZoomBadge.textContent = `${Math.round(state.imgZoom * 100)}%`;

  if (!state.workingCanvas) {
    svg.innerHTML = '';
    return;
  }

  if (state.mobCleanCadMode) {
    // Unified full-screen Clean CAD / DXF Output mode (toggled by left dot on mobile!)
    ctx.save();
    ctx.fillStyle = '#FAF8F3';
    ctx.fillRect(0, 0, tr.cw, tr.ch);
    const gridStep = Math.max(20, Math.round(32 * Math.min(2, Math.max(0.6, state.imgZoom))));
    ctx.strokeStyle = '#EAE5DA';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let gx = ((tr.ox % gridStep) + gridStep) % gridStep; gx < tr.cw; gx += gridStep) {
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, tr.ch);
    }
    for (let gy = ((tr.oy % gridStep) + gridStep) % gridStep; gy < tr.ch; gy += gridStep) {
      ctx.moveTo(0, gy);
      ctx.lineTo(tr.cw, gy);
    }
    ctx.stroke();
    ctx.restore();
  } else {
    const drawSrc = state.showImgMask && state.maskCanvas ? state.maskCanvas : state.workingCanvas;
    ctx.save();
    // White architectural paper backing + softened photo opacity (tracing-paper effect) so CAD lines & measures pop clearly!
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(tr.ox, tr.oy, tr.iw * tr.scale, tr.ih * tr.scale);
    ctx.globalAlpha = state.showImgMask ? 1.0 : 0.42;
    ctx.imageSmoothingEnabled = !state.showImgMask;
    ctx.drawImage(drawSrc, tr.ox, tr.oy, tr.iw * tr.scale, tr.ih * tr.scale);
    ctx.globalAlpha = 1.0;
    ctx.strokeStyle = '#141414';
    ctx.lineWidth = 1.25;
    ctx.strokeRect(tr.ox, tr.oy, tr.iw * tr.scale, tr.ih * tr.scale);
    ctx.restore();
  }

  let html = '';
  const unitSuffix = state.calibrated ? 'mm' : 'px';

  // 1) Perspective 4-corner handles
  if (state.activeTool === 'perspective' && state.perspCorners) {
    const scrPts = state.perspCorners.map(([x, y]) => imgToScreen(x, y));
    const polyStr = scrPts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    html += `<polygon points="${polyStr}" fill="rgba(200,50,40,0.12)" stroke="#C83228" stroke-width="2.5" stroke-dasharray="7 4" />`;
    const cornerLabels = ['TL', 'TR', 'BR', 'BL'];
    scrPts.forEach(([px, py], idx) => {
      html += `<g class="svg-handle-drag" data-persp-idx="${idx}">
        <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="12" fill="#C83228" stroke="#FFFFFF" stroke-width="2.5" />
        <text x="${px.toFixed(1)}" y="${(py + 3.5).toFixed(1)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700" fill="#FFFFFF" pointer-events="none">${cornerLabels[idx]}</text>
      </g>`;
    });
    svg.innerHTML = html;
    return;
  }

  // 2) Detected Shapes Overlay (Warm Brown #9A5523 so lines NEVER blend into black marker ink; edited/locked segments turn RED #C83228!)
  if (state.showImgOverlay && state.shapes.length > 0) {
    const activeShapes = state.shapes.filter((s) => !s.excluded);
    for (const s of activeShapes) {
      const isSel = s.id === state.selectedShapeId;
      const stroke = isSel ? '#8A4414' : '#A66332';
      const fill = isSel ? 'rgba(154, 85, 35, 0.16)' : 'rgba(166, 99, 50, 0.09)';
      const sw = isSel ? 3.2 : 2.3;

      if (s.circlePx) {
        const [cx, cy] = imgToScreen(s.circlePx.cx, s.circlePx.cy);
        const r = s.circlePx.r * tr.scale;
        const isCircleEdited = Boolean(s.lockedAxes && s.lockedAxes.d);
        const cStroke = isCircleEdited ? '#C83228' : stroke;
        html += `<circle class="svg-shape-hit" data-img-shape-id="${s.id}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}"
          fill="${fill}" stroke="${cStroke}" stroke-width="${isCircleEdited ? 3.6 : sw}" />`;

        // Always draw clear circle center crosshair (+) and dot on the photo overlay
        const arm = Math.max(8, Math.min(18, r * 0.32));
        html += `<g pointer-events="none">
          <line x1="${(cx - arm).toFixed(1)}" y1="${cy.toFixed(1)}" x2="${(cx + arm).toFixed(1)}" y2="${cy.toFixed(1)}" stroke="${cStroke}" stroke-width="2" />
          <line x1="${cx.toFixed(1)}" y1="${(cy - arm).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${(cy + arm).toFixed(1)}" stroke="${cStroke}" stroke-width="2" />
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.5" fill="${cStroke}" stroke="#FFFFFF" stroke-width="1.2" />
        </g>`;

        if (state.showImgMeasure && (isSel || state.calibRef?.shapeId === s.id)) {
          const diamVal = state.calibrated ? `Ø ${(s.circlePx.r * 2 * state.mmPerPx).toFixed(0)} mm` : `Ø ${(s.circlePx.r * 2).toFixed(0)} px`;
          const isRed = Boolean((s.lockedAxes && s.lockedAxes.d) || state.calibRef?.shapeId === s.id);
          html += renderMeasurePillSvg(cx, cy - r - 18, diamVal, s.id, 0, isRed);
        }
      } else if (s.segmentsPx && s.segmentsPx.length > 0) {
        // Render silky-smooth SVG Arcs + Lines directly over the photo WITH full edge & vertex editing!
        const firstScr = imgToScreen(s.segmentsPx[0].p1[0], s.segmentsPx[0].p1[1]);
        let d = `M ${firstScr[0].toFixed(1)} ${firstScr[1].toFixed(1)}`;
        for (const sg of s.segmentsPx) {
          const p2Scr = imgToScreen(sg.p2[0], sg.p2[1]);
          if (sg.type === 'arc') {
            const rScr = Math.max(0.5, sg.r * tr.scale).toFixed(1);
            d += ` A ${rScr} ${rScr} 0 ${sg.largeArc} ${sg.sweepFlag} ${p2Scr[0].toFixed(1)} ${p2Scr[1].toFixed(1)}`;
          } else {
            d += ` L ${p2Scr[0].toFixed(1)} ${p2Scr[1].toFixed(1)}`;
          }
        }
        d += ' Z';
        html += `<path class="svg-shape-hit" data-img-shape-id="${s.id}" d="${d}"
          fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" />`;

        // Draw locked arc/line segments in bold RED (#C83228)
        const locks = s.lockedAxes;
        if (locks && locks.edges) {
          s.segmentsPx.forEach((sg, i) => {
            if (!locks.edges[i]) return;
            const p1Scr = imgToScreen(sg.p1[0], sg.p1[1]);
            const p2Scr = imgToScreen(sg.p2[0], sg.p2[1]);
            if (sg.type === 'arc') {
              const rScr = Math.max(0.5, sg.r * tr.scale).toFixed(1);
              const sd = `M ${p1Scr[0].toFixed(1)} ${p1Scr[1].toFixed(1)} A ${rScr} ${rScr} 0 ${sg.largeArc} ${sg.sweepFlag} ${p2Scr[0].toFixed(1)} ${p2Scr[1].toFixed(1)}`;
              html += `<path d="${sd}" fill="none" stroke="#C83228" stroke-width="3.6" stroke-linecap="round" pointer-events="none" />`;
            } else {
              html += `<line x1="${p1Scr[0].toFixed(1)}" y1="${p1Scr[1].toFixed(1)}" x2="${p2Scr[0].toFixed(1)}" y2="${p2Scr[1].toFixed(1)}"
                stroke="#C83228" stroke-width="3.6" stroke-linecap="round" pointer-events="none" />`;
            }
          });
        }

        // Interactive segment hit targets (click ANY line or arc to edit its length/calibration!)
        if (state.activeTool !== 'ruler') {
          const edgeCls = state.activeTool === 'addPoint' ? 'svg-edge-hit add-mode' : 'svg-edge-hit';
          s.segmentsPx.forEach((sg, i) => {
            const p1Scr = imgToScreen(sg.p1[0], sg.p1[1]);
            const p2Scr = imgToScreen(sg.p2[0], sg.p2[1]);
            if (sg.type === 'arc') {
              const rScr = Math.max(0.5, sg.r * tr.scale).toFixed(1);
              const sd = `M ${p1Scr[0].toFixed(1)} ${p1Scr[1].toFixed(1)} A ${rScr} ${rScr} 0 ${sg.largeArc} ${sg.sweepFlag} ${p2Scr[0].toFixed(1)} ${p2Scr[1].toFixed(1)}`;
              html += `<path class="${edgeCls}" fill="none" data-edge-shape="${s.id}" data-edge-idx="${i}" d="${sd}" />`;
            } else {
              html += `<line class="${edgeCls}" data-edge-shape="${s.id}" data-edge-idx="${i}"
                x1="${p1Scr[0].toFixed(1)}" y1="${p1Scr[1].toFixed(1)}" x2="${p2Scr[0].toFixed(1)}" y2="${p2Scr[1].toFixed(1)}" />`;
            }
          });
        }

        // Clickable dimension pills on selected shape's prominent straight segments (or longest segment)
        if (state.showImgMeasure && (isSel || state.calibRef?.shapeId === s.id) && state.activeTool !== 'addPoint' && state.activeTool !== 'delPoint') {
          const [centX, centY] = imgToScreen(s.centroidPx[0], s.centroidPx[1]);
          const segCandidates = s.segmentsPx
            .map((sg, idx) => ({ sg, idx, lenPx: Math.hypot(sg.p2[0] - sg.p1[0], sg.p2[1] - sg.p1[1]) }))
            .filter((item) => item.lenPx * tr.scale >= 36);
          const pillItems = segCandidates.length <= 8
            ? segCandidates
            : segCandidates.sort((a, b) => b.lenPx - a.lenPx).slice(0, 6);
          for (const { sg, idx, lenPx } of pillItems) {
            const sA = imgToScreen(sg.p1[0], sg.p1[1]);
            const sB = imgToScreen(sg.p2[0], sg.p2[1]);
            const mx = (sA[0] + sB[0]) * 0.5;
            const my = (sA[1] + sB[1]) * 0.5;
            const edx = sB[0] - sA[0];
            const edy = sB[1] - sA[1];
            const elen = Math.hypot(edx, edy) || 1;
            let nx = -edy / elen;
            let ny = edx / elen;
            if ((mx - centX) * nx + (my - centY) * ny < 0) {
              nx = -nx;
              ny = -ny;
            }
            const outDist = Math.abs(nx) > Math.abs(ny) ? 28 : 16;
            const isLockedSeg = Boolean(locks && locks.edges && locks.edges[idx]);
            const txt = state.calibrated
              ? `${(lenPx * state.mmPerPx).toFixed(0)} ${unitSuffix}`
              : `${lenPx.toFixed(0)} px`;
            html += renderMeasurePillSvg(mx + nx * outDist, my + ny * outDist, txt, s.id, idx, isLockedSeg);
          }
        }

        // Interactive vertex handles at every arc/line junction (shown on selected shape or angle-edited vertices)
        const angleLocks = (s.lockedAxes && s.lockedAxes.angles) || {};
        if (state.activeTool !== 'ruler') {
          const denseCurve = s.segmentsPx.length > 14;
          s.segmentsPx.forEach((sg, vIdx) => {
            const hasEditedAngle = angleLocks[vIdx] !== undefined;
            if (!isSel && !hasEditedAngle) return;
            const [vx, vy] = imgToScreen(sg.p1[0], sg.p1[1]);
            const isVSel = isSel && state.selectedVertexIdx === vIdx;
            const r = hasEditedAngle ? 8.5 : isVSel ? 8.5 : isSel ? (denseCurve ? 5.2 : 7) : 5.5;
            const fillV = hasEditedAngle ? '#E07A00' : isVSel ? '#C83228' : '#FFFFFF';
            html += `<g class="svg-vertex-handle" data-vertex-shape="${s.id}" data-vertex-idx="${vIdx}">
              <circle cx="${vx.toFixed(1)}" cy="${vy.toFixed(1)}" r="13" fill="transparent" />
              <circle class="svg-vertex-dot" cx="${vx.toFixed(1)}" cy="${vy.toFixed(1)}" r="${r}"
                fill="${fillV}" stroke="#141414" stroke-width="${hasEditedAngle ? '2.4' : '2.0'}" />
            </g>`;
            if (hasEditedAngle) {
              const degStr = `${Number(angleLocks[vIdx]).toFixed(0)}°`;
              const bw = Math.max(42, degStr.length * 9.5 + 12);
              html += `<g pointer-events="none">
                <rect x="${(vx + 10).toFixed(1)}" y="${(vy - 24).toFixed(1)}" width="${bw.toFixed(1)}" height="23" fill="#E07A00" stroke="#141414" stroke-width="1.4" />
                <text x="${(vx + 10 + bw * 0.5).toFixed(1)}" y="${(vy - 8).toFixed(1)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="13.5" font-weight="700" fill="#FFFFFF">${degStr}</text>
              </g>`;
            }
          });
        }
      } else {
        const scrPts = s.pointsPx.map(([x, y]) => imgToScreen(x, y));
        const polyStr = scrPts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
        html += `<polygon class="svg-shape-hit" data-img-shape-id="${s.id}" points="${polyStr}"
          fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`;

        // Draw ALL locked segments in bold RED (#C83228)
        const locks = s.lockedAxes;
        const isRectLike = scrPts.length === 4 && ['square', 'rectangle'].includes(s.kind);
        if (locks) {
          for (let i = 0; i < scrPts.length; i++) {
            const a = scrPts[i];
            const b = scrPts[(i + 1) % scrPts.length];
            const isHoriz = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]);
            const isLockedSeg = isRectLike
              ? (isHoriz && locks.w) || (!isHoriz && locks.h)
              : Boolean(locks.edges && locks.edges[i]);
            if (isLockedSeg) {
              html += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"
                stroke="#C83228" stroke-width="3.6" stroke-linecap="round" pointer-events="none" />`;
            }
          }
        }

        // Interactive edge hit targets (for calibrating OR adding control points!)
        if (state.activeTool !== 'ruler') {
          const edgeCls = state.activeTool === 'addPoint' ? 'svg-edge-hit add-mode' : 'svg-edge-hit';
          for (let i = 0; i < scrPts.length; i++) {
            const a = scrPts[i];
            const b = scrPts[(i + 1) % scrPts.length];
            html += `<line class="${edgeCls}" data-edge-shape="${s.id}" data-edge-idx="${i}"
              x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" />`;
          }
        }

        // Clickable dimension pills for selected shape
        if (state.showImgMeasure && scrPts.length >= 3 && (isSel || state.calibRef?.shapeId === s.id) && state.activeTool !== 'addPoint' && state.activeTool !== 'delPoint') {
          const [centX, centY] = imgToScreen(s.centroidPx[0], s.centroidPx[1]);
          const pillEdges = isRectLike ? [0, 1] : scrPts.length <= 12 ? scrPts.map((_, idx) => idx) : [0];
          for (const ei of pillEdges) {
            const pA = s.pointsPx[ei];
            const pB = s.pointsPx[(ei + 1) % s.pointsPx.length];
            const lenPx = Math.hypot(pB[0] - pA[0], pB[1] - pA[1]);
            if (lenPx * tr.scale < 34) continue;
            const sA = scrPts[ei];
            const sB = scrPts[(ei + 1) % scrPts.length];
            const mx = (sA[0] + sB[0]) * 0.5;
            const my = (sA[1] + sB[1]) * 0.5;
            const edx = sB[0] - sA[0];
            const edy = sB[1] - sA[1];
            const elen = Math.hypot(edx, edy) || 1;
            let nx = -edy / elen;
            let ny = edx / elen;
            if ((mx - centX) * nx + (my - centY) * ny < 0) {
              nx = -nx;
              ny = -ny;
            }
            const outDist = Math.abs(nx) > Math.abs(ny) ? 28 : 16;
            const px = mx + nx * outDist;
            const py = my + ny * outDist;
            const isHoriz = Math.abs(edx) >= Math.abs(edy);
            const isLockedSeg =
              locks &&
              (isRectLike
                ? (isHoriz && locks.w) || (!isHoriz && locks.h)
                : Boolean(locks.edges && locks.edges[ei]));
            const isActiveRef = Boolean(isLockedSeg);
            const txt = state.calibrated
              ? `${(lenPx * state.mmPerPx).toFixed(0)} ${unitSuffix}`
              : `${lenPx.toFixed(0)} px`;
            html += renderMeasurePillSvg(px, py, txt, s.id, ei, isActiveRef);
          }
        }

        // Control point handles: show on selected shape (plus any edited-angle vertex) to keep multi-part drawings clean!
        const angleLocks = (s.lockedAxes && s.lockedAxes.angles) || {};
        if (state.activeTool !== 'ruler') {
          const denseCurve = scrPts.length > 14;
          scrPts.forEach(([vx, vy], vIdx) => {
            const hasEditedAngle = angleLocks[vIdx] !== undefined;
            if (!isSel && !hasEditedAngle) return;
            const isVSel = isSel && state.selectedVertexIdx === vIdx;
            const r = hasEditedAngle ? 8.5 : isVSel ? 8.5 : isSel ? (denseCurve ? 5.2 : 7.0) : 5.5;
            const fillV = hasEditedAngle ? '#E07A00' : isVSel ? '#C83228' : '#FFFFFF';
            html += `<g class="svg-vertex-handle" data-vertex-shape="${s.id}" data-vertex-idx="${vIdx}">
              <circle cx="${vx.toFixed(1)}" cy="${vy.toFixed(1)}" r="13" fill="transparent" />
              <circle class="svg-vertex-dot" cx="${vx.toFixed(1)}" cy="${vy.toFixed(1)}" r="${r}"
                fill="${fillV}" stroke="#141414" stroke-width="${hasEditedAngle ? '2.4' : denseCurve && !isVSel ? '1.6' : '2.2'}" />
            </g>`;
            if (hasEditedAngle) {
              const degStr = `${Number(angleLocks[vIdx]).toFixed(0)}°`;
              const bw = Math.max(42, degStr.length * 9.5 + 12);
              html += `<g pointer-events="none">
                <rect x="${(vx + 10).toFixed(1)}" y="${(vy - 24).toFixed(1)}" width="${bw.toFixed(1)}" height="23" fill="#E07A00" stroke="#141414" stroke-width="1.4" />
                <text x="${(vx + 10 + bw * 0.5).toFixed(1)}" y="${(vy - 8).toFixed(1)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="13.5" font-weight="700" fill="#FFFFFF">${degStr}</text>
              </g>`;
            }
          });
        }
      }

      // Large clear number badge (1, 2, 3...)
      const hasCenteredHole =
        !s.isHole &&
        activeShapes.some(
          (other) =>
            other.isHole &&
            Math.hypot(other.centroidPx[0] - s.centroidPx[0], other.centroidPx[1] - s.centroidPx[1]) < 45
        );
      let labelImgX = s.centroidPx[0];
      let labelImgY = s.centroidPx[1];
      if (hasCenteredHole && !s.circlePx) {
        const minY = Math.min(...s.pointsPx.map((p) => p[1]));
        labelImgY = minY + 38;
      } else if (s.circlePx) {
        // Offset circle badge slightly below the center crosshair so the center (+) is always 100% visible!
        labelImgY = s.circlePx.cy + Math.max(24, s.circlePx.r * 0.55);
      }
      const [scx, scy] = imgToScreen(labelImgX, labelImgY);
      const badgeTxt = String(s.index);
      const badgeW = Math.max(32, badgeTxt.length * 11 + 14);
      html += `<g pointer-events="none">
        <rect x="${(scx - badgeW * 0.5).toFixed(1)}" y="${(scy - 14).toFixed(1)}" width="${badgeW.toFixed(1)}" height="28" fill="${isSel ? '#141414' : 'rgba(255,255,255,0.96)'}" stroke="#141414" stroke-width="1.6" />
        <text x="${scx.toFixed(1)}" y="${(scy + 5.5).toFixed(1)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="16" font-weight="700" fill="${isSel ? '#FFFFFF' : '#141414'}">
          ${badgeTxt}
        </text>
      </g>`;
    }
  }

  // 3) Active ruler or currently targeted edge (only RED when already edited/locked; dashed brown-amber while previewing!)
  if (state.showImgMeasure && state.calibRef && state.activeTool !== 'addPoint') {
    const [x1, y1] = imgToScreen(state.calibRef.p1[0], state.calibRef.p1[1]);
    const [x2, y2] = imgToScreen(state.calibRef.p2[0], state.calibRef.p2[1]);
    let refLocked = state.calibRef.type === 'ruler' && state.calibrated;
    if (state.calibRef.shapeId) {
      const refS = state.shapes.find((sh) => sh.id === state.calibRef.shapeId);
      if (refS && refS.lockedAxes) {
        if (refS.circlePx) refLocked = Boolean(refS.lockedAxes.d);
        else if (['square', 'rectangle'].includes(refS.kind)) {
          const isH = Math.abs(state.calibRef.p2[0] - state.calibRef.p1[0]) >= Math.abs(state.calibRef.p2[1] - state.calibRef.p1[1]);
          refLocked = isH ? Boolean(refS.lockedAxes.w) : Boolean(refS.lockedAxes.h);
        } else {
          refLocked = Boolean(refS.lockedAxes.edges && refS.lockedAxes.edges[state.calibRef.edgeIdx || 0]);
        }
      }
    }
    const lineCol = refLocked ? '#C83228' : '#8A4414';
    const dash = state.calibRef.type === 'ruler' || !refLocked ? '7 4' : 'none';
    html += `<g pointer-events="none">
      <line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"
        stroke="${lineCol}" stroke-width="${refLocked ? '3.8' : '3.0'}" stroke-dasharray="${dash}" />
      <circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="4.8" fill="${lineCol}" stroke="#FFFFFF" stroke-width="1.8" />
      <circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="4.8" fill="${lineCol}" stroke="#FFFFFF" stroke-width="1.8" />
    </g>`;
    if (state.calibRef.type === 'ruler') {
      const mx = (x1 + x2) * 0.5;
      const my = (y1 + y2) * 0.5;
      const labelTxt = state.calibrated
        ? `${(state.calibRef.pxLen * state.mmPerPx).toFixed(1)} mm`
        : `${state.calibRef.pxLen.toFixed(0)} px`;
      html += renderMeasurePillSvg(mx, my - 18, labelTxt, '__ruler__', 0, refLocked);
    }
  }

  // 4) Live 2-Point Ruler Draft Line
  if (state.activeTool === 'ruler' && state.rulerDraftP1 && state.rulerMousePt) {
    const [x1, y1] = imgToScreen(state.rulerDraftP1[0], state.rulerDraftP1[1]);
    const [x2, y2] = imgToScreen(state.rulerMousePt[0], state.rulerMousePt[1]);
    const distPx = Math.hypot(state.rulerMousePt[0] - state.rulerDraftP1[0], state.rulerMousePt[1] - state.rulerDraftP1[1]);
    html += `<g pointer-events="none">
      <line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#C83228" stroke-width="2.5" stroke-dasharray="6 4" />
      <circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="5" fill="#C83228" stroke="#FFFFFF" stroke-width="1.8" />
      <circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="4.5" fill="#141414" stroke="#FFFFFF" stroke-width="1.5" />
      <rect x="${((x1 + x2) * 0.5 - 36).toFixed(1)}" y="${((y1 + y2) * 0.5 - 24).toFixed(1)}" width="72" height="18" fill="#141414" />
      <text x="${((x1 + x2) * 0.5).toFixed(1)}" y="${((y1 + y2) * 0.5 - 12).toFixed(1)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" fill="#FFFFFF">${distPx.toFixed(0)} px</text>
    </g>`;
  }

  svg.innerHTML = html;
}

function renderMeasurePillSvg(x, y, text, shapeId, edgeIdx, isRef) {
  const w = Math.max(76, text.length * 9.6 + 18);
  const bg = isRef ? '#C83228' : '#FFFFFF';
  const fg = isRef ? '#FFFFFF' : '#141414';
  return `<g class="svg-measure-pill" data-pill-shape="${shapeId}" data-pill-edge="${edgeIdx}">
    <rect x="${(x - w * 0.5).toFixed(1)}" y="${(y - 14).toFixed(1)}" width="${w.toFixed(1)}" height="28"
      fill="${bg}" stroke="#141414" stroke-width="1.6" />
    <text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="middle"
      font-family="JetBrains Mono, monospace" font-size="14" font-weight="700" fill="${fg}">${text}</text>
  </g>`;
}

// ============================================================================
// 10. RIGHT VIEWPORT (DXF) & SIDEBAR SYNC
// ============================================================================
function updateAllViews() {
  state.cadModel = buildScaledCadModel(state.shapes, state.calibrated ? state.mmPerPx : 1, state.dxfOriginMode);
  renderLeftImageCanvasAndOverlay();
  renderRightDxfViewport();
  renderSidebarState();
}

function renderRightDxfViewport() {
  const model = state.cadModel;
  const res = renderDxfSvgMarkup(model, {
    showExt: state.dxfLayerExt,
    showHoles: state.dxfLayerHoles,
    showDims: state.dxfLayerDims,
    showBoard: state.dxfLayerBoard,
    showGrid: state.dxfShowGrid,
    selectedId: state.selectedShapeId,
    calibrated: state.calibrated,
    zoom: state.dxfZoom,
    pan: state.dxfPan,
    kindLabelFn: kindLabel
  });

  els.dxfViewerSvg.setAttribute('viewBox', res.viewBox);
  els.dxfViewerSvg.innerHTML = res.innerHtml;
  els.dxfZoomBadge.textContent = `${Math.round(state.dxfZoom * 100)}%`;

  const u = state.calibrated ? 'mm' : 'px';
  if (model.shapesMm.length > 0) {
    els.headerDxfTitle.textContent = `DXF: ${model.boundsMm.width.toFixed(1)} × ${model.boundsMm.height.toFixed(1)} ${u}`;
    els.dxfOverlayBadge.textContent = state.calibrated ? t('badgeScale1to1') : t('badgeUnscaledPx');
    els.dxfOverlayDims.textContent = `${model.shapesMm.length} ${t('dimShapes')} · ${model.boundsMm.width.toFixed(0)} × ${model.boundsMm.height.toFixed(0)} ${u}`;
  } else {
    els.headerDxfTitle.textContent = '02 / DXF (1:1 mm)';
    els.dxfOverlayBadge.textContent = '1:1 MM';
    els.dxfOverlayDims.textContent = `0 ${t('dimShapes')}`;
  }

  const selMm = model.shapesMm.find((s) => s.id === state.selectedShapeId);
  if (selMm) {
    els.dxfPieceHud.hidden = false;
    els.dxfHudColor.style.backgroundColor = selMm.color;
    els.dxfHudTitle.textContent = `${selMm.index}`;
    let dimDesc = '';
    if (selMm.circleMm) {
      dimDesc = `Ø ${(selMm.circleMm.r * 2).toFixed(0)} ${u}`;
    } else if (selMm.segmentsMm && selMm.segmentsMm.length > 0) {
      const nArcs = selMm.segmentsMm.filter((sg) => sg.type === 'arc').length;
      const nLines = selMm.segmentsMm.length - nArcs;
      dimDesc = `${selMm.widthMm.toFixed(0)} × ${selMm.heightMm.toFixed(0)} ${u} · ${nArcs} ${t('wordArcs')} · ${nLines} ${t('wordLines')}`;
    } else {
      dimDesc = `${selMm.widthMm.toFixed(0)} × ${selMm.heightMm.toFixed(0)} ${u} · ${selMm.pointsMm.length} pts`;
    }
    const areaDesc = state.calibrated ? ` · ${selMm.areaM2.toFixed(3)} m²` : '';
    els.dxfHudDesc.textContent = dimDesc + areaDesc;
  } else {
    els.dxfPieceHud.hidden = true;
  }
}

function renderSidebarState() {
  const model = state.cadModel;
  const activeCount = model.shapesMm.length;
  const u = state.calibrated ? 'mm' : 'px';

  els.headerImageTitle.textContent = state.workingCanvas
    ? `01 / ${t('step1')} — ${state.imageName}`
    : `01 / ${t('step1')}`;

  els.scaleStatusPill.textContent = state.calibrated ? t('scaleCalibrated') : t('scaleUncalibrated');
  els.scaleStatusPill.classList.toggle('calibrated', state.calibrated);
  els.scaleStatusPill.classList.toggle('uncalibrated', !state.calibrated);
  els.calibRefInfo.textContent = state.calibRef ? state.calibRef.label : t('calibRefDefault');

  if (els.btnStepUpload) els.btnStepUpload.classList.toggle('active', !state.workingCanvas);
  if (els.btnStepMeasure) els.btnStepMeasure.classList.toggle('active', Boolean(state.workingCanvas) && !state.calibrated);
  if (els.btnStepExport) els.btnStepExport.classList.toggle('active', Boolean(state.workingCanvas) && state.calibrated);

  // Sync advanced hole checkbox & object angle with currently selected shape
  const selShape = state.shapes.find((s) => s.id === state.selectedShapeId && !s.excluded);
  if (els.chkToggleHoleAdv) {
    els.chkToggleHoleAdv.checked = Boolean(selShape && selShape.isHole);
    els.chkToggleHoleAdv.disabled = !selShape;
  }
  if (els.inputObjectAngle && document.activeElement !== els.inputObjectAngle) {
    els.inputObjectAngle.value = selShape ? String(Math.round(selShape.angleDeg || 0)) : '0';
  }

  // Sync quick toggles
  els.btnQuickAuto90.classList.toggle('active', state.rectify90);
  els.btnQuickAuto90.setAttribute('aria-pressed', state.rectify90 ? 'true' : 'false');
  els.btnQuickAutoCircle.classList.toggle('active', state.autoCircle);
  els.btnQuickAutoCircle.setAttribute('aria-pressed', state.autoCircle ? 'true' : 'false');
  els.btnQuickArcsLines.classList.toggle('active', state.arcsAndLines);
  els.btnQuickArcsLines.setAttribute('aria-pressed', state.arcsAndLines ? 'true' : 'false');

  if (activeCount > 0) {
    const extCount = model.shapesMm.filter((s) => !s.isHole).length;
    const holeCount = model.shapesMm.filter((s) => s.isHole).length;
    els.sidebarExportSpec.innerHTML = `<strong>${activeCount} ${t('dimShapes')}</strong> (${extCount} ext · ${holeCount} int) → <strong>${model.boundsMm.width.toFixed(0)} × ${model.boundsMm.height.toFixed(0)} ${u}</strong>`;
  } else {
    els.sidebarExportSpec.innerHTML = `<span>${t('exportSpecEmpty')}</span>`;
  }
}

// ============================================================================
// 11. EXPORT .DXF, INSPECTOR MODAL & TECHNICAL PLAN PDF MODAL
// ============================================================================
function buildCurrentDxfPackage() {
  const model = state.cadModel || buildScaledCadModel(state.shapes, state.mmPerPx, state.dxfOriginMode);
  const { dxf, entityCount } = generateDxfString(model, {
    entityType: state.dxfEntityType,
    includeLabels: state.dxfIncludeLabels,
    includeBoard: state.dxfIncludeBoard,
    kindLabelFn: kindLabel
  });
  const baseName = (state.imageName || 'drawing').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '-');
  const wStr = Math.round(model.boundsMm.width);
  const hStr = Math.round(model.boundsMm.height);
  const filename = `draw-x-${baseName}-${wStr}x${hStr}mm.dxf`;
  return { dxf, entityCount, filename, model };
}

function downloadCurrentDxf() {
  const pkg = buildCurrentDxfPackage();
  if (pkg.model.shapesMm.length === 0) {
    showToast(t('toastNoShapes'));
    return;
  }
  const blob = new Blob([pkg.dxf], { type: 'application/dxf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = pkg.filename;
  a.click();
  URL.revokeObjectURL(url);
  showToast(`${t('toastDxfSaved')}: ${pkg.filename}`);
}

let cachedExportPkg = null;

function openExportShareModal() {
  const pkg = buildCurrentDxfPackage();
  if (pkg.model.shapesMm.length === 0) {
    showToast(t('toastNoShapes'));
    return;
  }
  cachedExportPkg = pkg;
  const modal = document.getElementById('exportShareModal');
  const fileEl = document.getElementById('exportSheetFilename');
  if (fileEl) fileEl.textContent = pkg.filename;
  if (modal) modal.hidden = false;
}

async function saveDxfWithLocationPicker() {
  const pkg = cachedExportPkg || buildCurrentDxfPackage();
  if (pkg.model.shapesMm.length === 0) {
    showToast(t('toastNoShapes'));
    return;
  }
  const modal = document.getElementById('exportShareModal');
  if (modal) modal.hidden = true;

  // Use OS "Save As..." folder chooser when supported by browser
  if (typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function') {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: pkg.filename,
        types: [
          {
            description: 'CAD Drawing (.DXF)',
            accept: { 'application/dxf': ['.dxf'] }
          }
        ]
      });
      const writable = await handle.createWritable();
      await writable.write(pkg.dxf);
      await writable.close();
      showToast(`${t('toastDxfSaved')}: ${handle.name || pkg.filename}`);
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }

  downloadCurrentDxf();
}

async function shareDxfToDeviceApp() {
  const pkg = cachedExportPkg || buildCurrentDxfPackage();
  if (pkg.model.shapesMm.length === 0) {
    showToast(t('toastNoShapes'));
    return;
  }
  const modal = document.getElementById('exportShareModal');
  if (modal) modal.hidden = true;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File === 'function') {
    // 1) Try native .dxf file first (supported directly on iOS Safari & browsers without strict extension filter)
    // 2) Fallback to .dxf.txt ('text/plain') if Chromium blocks .dxf extension in canShare, so the native OS App Picker STILL opens!
    const candidates = [
      { name: pkg.filename, mime: 'application/octet-stream' },
      { name: pkg.filename, mime: 'application/dxf' },
      { name: pkg.filename, mime: 'text/plain' },
      { name: `${pkg.filename}.txt`, mime: 'text/plain' }
    ];

    let shareFile = null;
    for (const c of candidates) {
      try {
        const f = new File([pkg.dxf], c.name, { type: c.mime });
        if (!navigator.canShare || navigator.canShare({ files: [f] })) {
          shareFile = f;
          break;
        }
      } catch {
        // Continue checking candidates
      }
    }

    if (shareFile) {
      try {
        await navigator.share({
          files: [shareFile],
          title: pkg.filename
        });
        showToast(`${t('toastShared')}: ${pkg.filename}`);
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    // Fallback to native app share with summary text
    try {
      const u = state.calibrated ? 'mm' : 'px';
      await navigator.share({
        title: pkg.filename,
        text: `DRAW-X — ${pkg.filename} (${pkg.model.shapesMm.length} ${t('dimShapes')} · ${pkg.model.boundsMm.width.toFixed(0)}×${pkg.model.boundsMm.height.toFixed(0)} ${u})`
      });
      downloadCurrentDxf();
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }

  // Browsers without Web Share API -> open Save As location picker
  await saveDxfWithLocationPicker();
}

function openDxfInspectorModal() {
  const pkg = buildCurrentDxfPackage();
  els.textareaDxfPreview.value = pkg.dxf;
  const kb = (new Blob([pkg.dxf]).size / 1024).toFixed(1);
  els.dxfByteSize.textContent = `${kb} KB`;

  const extCount = pkg.model.shapesMm.filter((s) => !s.isHole).length;
  const holeCount = pkg.model.shapesMm.filter((s) => s.isHole).length;
  els.dxfSummaryCards.innerHTML = `
    <div class="factory-mat-pill"><span>OVERALL DIMENSIONS</span><strong>${pkg.model.boundsMm.width.toFixed(1)} × ${pkg.model.boundsMm.height.toFixed(1)} mm</strong></div>
    <div class="factory-mat-pill"><span>CAD ENTITIES</span><strong>${pkg.entityCount} (${state.dxfEntityType})</strong></div>
    <div class="factory-mat-pill"><span>LAYER 01 EXTERIOR</span><strong>${extCount} contours</strong></div>
    <div class="factory-mat-pill"><span>LAYER 02 INTERIOR</span><strong>${holeCount} holes</strong></div>
  `;
  els.dxfModal.hidden = false;
}

function openPlanPdfModal() {
  const model = state.cadModel || buildScaledCadModel(state.shapes, state.mmPerPx, state.dxfOriginMode);
  const svgRes = renderDxfSvgMarkup(model, {
    showExt: true,
    showHoles: true,
    showDims: true,
    showBoard: state.dxfLayerBoard,
    showGrid: true,
    selectedId: null,
    calibrated: state.calibrated,
    zoom: 1,
    pan: [0, 0],
    kindLabelFn: kindLabel
  });
  const u = state.calibrated ? 'mm' : 'px';
  const today = new Date().toISOString().slice(0, 10);

  const rowsHtml = model.shapesMm
    .map((s) => {
      const dimsStr = s.circleMm
        ? `Ø ${(s.circleMm.r * 2).toFixed(1)} ${u}`
        : `${s.widthMm.toFixed(1)} × ${s.heightMm.toFixed(1)} ${u}`;
      return `<tr>
        <td><strong>#${String(s.index).padStart(2, '0')}</strong></td>
        <td>${kindLabel(s.kind)}</td>
        <td>${s.layer}</td>
        <td>${dimsStr}</td>
        <td>${s.perimeterMm.toFixed(1)} ${u}</td>
        <td>${state.calibrated ? s.areaM2.toFixed(3) + ' m²' : '—'}</td>
      </tr>`;
    })
    .join('');

  els.planSheet.innerHTML = `
    <div class="shop-title-block">
      <div class="shop-tb-cell"><span>PROJECT / FILE</span><strong>DRAW-X — ${state.imageName || 'DRAWING'}</strong></div>
      <div class="shop-tb-cell"><span>OVERALL DIMENSIONS</span><strong>${model.boundsMm.width.toFixed(1)} × ${model.boundsMm.height.toFixed(1)} ${u}</strong></div>
      <div class="shop-tb-cell"><span>DXF SCALE</span><strong>${state.calibrated ? '1:1 MILLIMETERS' : 'UNSCALED'}</strong></div>
      <div class="shop-tb-cell"><span>DATE / PIECES</span><strong>${today} · ${model.shapesMm.length} pcs</strong></div>
    </div>
    <div style="border:1.5px solid #141414;background:#FAF8F3;height:430px;padding:10px;">
      <svg viewBox="${svgRes.viewBox}" style="width:100%;height:100%;" preserveAspectRatio="xMidYMid meet">${svgRes.innerHtml}</svg>
    </div>
    <table class="shop-table">
      <thead>
        <tr>
          <th>ID</th>
          <th>DETECTED SHAPE</th>
          <th>CNC / DXF LAYER</th>
          <th>DIMENSIONS (${u.toUpperCase()})</th>
          <th>PERIMETER</th>
          <th>AREA</th>
        </tr>
      </thead>
      <tbody>${rowsHtml || '<tr><td colspan="6">No shapes detected</td></tr>'}</tbody>
    </table>
  `;
  els.planModal.hidden = false;
}

// ============================================================================
// 12. INTERACTIVE EVENTS (QUICK TOOLS, CONTROL POINTS, DELETE KEY, ZOOM/PAN)
// ============================================================================
function syncToolModeUI() {
  document.getElementById('btnModeSketch').classList.toggle('active', state.detectionMode === 'sketch');
  document.getElementById('btnModeSolid').classList.toggle('active', state.detectionMode === 'solid');
  document.getElementById('btnToolRuler').classList.toggle('active', state.activeTool === 'ruler');
  document.getElementById('btnToolPerspective').classList.toggle('active', state.activeTool === 'perspective');
  els.btnToolAddPoint.classList.toggle('active', state.activeTool === 'addPoint');

  els.imageStageWrapper.classList.toggle('tool-crosshair', state.activeTool === 'ruler' || state.activeTool === 'addPoint');

  if (state.activeTool === 'addPoint') {
    els.toolModeText.textContent = t('hintAddPoint');
    els.toolModeBanner.hidden = false;
  } else {
    els.toolModeBanner.hidden = true;
  }
}

function setAdvancedOpen(open, persist = true) {
  state.advancedOpen = open;
  els.advancedPanel.hidden = !open;
  els.imgLayerToggles.hidden = !open;
  els.dxfLayerToggles.hidden = !open;
  els.btnToggleAdvanced.classList.toggle('active-toggle', open);
  els.btnSidebarToggleAdvanced.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (persist) savePersistedSettings();
}

els.btnToggleAdvanced.addEventListener('click', () => setAdvancedOpen(!state.advancedOpen));
els.btnSidebarToggleAdvanced.addEventListener('click', () => setAdvancedOpen(!state.advancedOpen));

// 3-Step Topbar Shortcuts
els.btnStepUpload.addEventListener('click', () => els.fileInputImage.click());
els.btnStepMeasure.addEventListener('click', () => {
  els.inputRealMeasure.focus();
  els.inputRealMeasure.select();
});
els.btnStepExport.addEventListener('click', downloadCurrentDxf);

// Upload triggers
document.getElementById('btnEmptyUpload').addEventListener('click', () => els.fileInputImage.click());
document.getElementById('btnEmptyLoadSample').addEventListener('click', () => loadSample('squareHole'));
els.uploadDropzone.addEventListener('click', () => els.fileInputImage.click());
els.uploadDropzone.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    els.fileInputImage.click();
  }
});

els.fileInputImage.addEventListener('change', (e) => {
  if (e.target.files && e.target.files[0]) handleImageFile(e.target.files[0]);
  e.target.value = '';
});

// Drag & Drop anywhere on dropzone or left viewport
[els.uploadDropzone, els.imageStageWrapper].forEach((zone) => {
  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    els.uploadDropzone.classList.add('dragover');
  });
  zone.addEventListener('dragleave', () => els.uploadDropzone.classList.remove('dragover'));
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    els.uploadDropzone.classList.remove('dragover');
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (!file) return;
    if (/\.dxf$/i.test(file.name)) loadExternalDxfFile(file);
    else handleImageFile(file);
  });
});

window.addEventListener('paste', (e) => {
  const items = e.clipboardData && e.clipboardData.items;
  if (!items) return;
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      handleImageFile(item.getAsFile());
      break;
    }
  }
});

// Keyboard shortcuts: Delete / Backspace to delete selected vertex or shape, Escape to cancel tool, Ctrl+Z to undo
window.addEventListener('keydown', (e) => {
  const tag = (document.activeElement && document.activeElement.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    undoLastEdit();
    return;
  }

  if (e.code === 'Space' && !e.repeat) {
    e.preventDefault();
    state.spacePanHeld = true;
    els.imageStageWrapper.classList.add('pan-mode');
    els.dxfStageWrapper.classList.add('pan-mode');
    return;
  }

  if (e.key === 'Escape') {
    state.activeTool = 'select';
    state.imgPanMode = false;
    state.dxfPanMode = false;
    state.rulerDraftP1 = null;
    els.perspectiveBar.hidden = true;
    els.quickMeasurePopover.hidden = true;
    els.vertexAnglePopover.hidden = true;
    els.btnImgPanMode.classList.remove('active');
    els.btnDxfPanMode.classList.remove('active');
    els.imageStageWrapper.classList.remove('pan-mode');
    els.dxfStageWrapper.classList.remove('pan-mode');
    syncToolModeUI();
    renderLeftImageCanvasAndOverlay();
    return;
  }

  if (e.key === 'Delete' || e.key === 'Backspace') {
    e.preventDefault();
    const selShape = state.shapes.find((s) => s.id === state.selectedShapeId && !s.excluded);
    if (selShape && !selShape.circlePx && state.selectedVertexIdx !== null) {
      deleteControlPoint(selShape, state.selectedVertexIdx);
    } else if (selShape) {
      deleteSelectedShape();
    }
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    state.spacePanHeld = false;
    if (!state.imgPanMode) els.imageStageWrapper.classList.remove('pan-mode');
    if (!state.dxfPanMode) els.dxfStageWrapper.classList.remove('pan-mode');
  }
});

// Object angle rotation & Vertex angle popover events
document.getElementById('btnApplyObjAngle').addEventListener('click', () => {
  const shape = state.shapes.find((s) => s.id === state.selectedShapeId && !s.excluded);
  if (shape) rotateShapeToAngleDeg(shape, parseFloat(els.inputObjectAngle.value));
});
els.inputObjectAngle.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const shape = state.shapes.find((s) => s.id === state.selectedShapeId && !s.excluded);
    if (shape) rotateShapeToAngleDeg(shape, parseFloat(els.inputObjectAngle.value));
  }
});

document.getElementById('btnVaApply').addEventListener('click', () => {
  const shape = state.shapes.find((s) => s.id === state.selectedShapeId && !s.excluded);
  if (shape && state.selectedVertexIdx !== null) {
    setVertexAngleDeg(shape, state.selectedVertexIdx, parseFloat(els.vaInput.value));
  }
});
els.vaInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const shape = state.shapes.find((s) => s.id === state.selectedShapeId && !s.excluded);
    if (shape && state.selectedVertexIdx !== null) {
      setVertexAngleDeg(shape, state.selectedVertexIdx, parseFloat(els.vaInput.value));
    }
  }
  if (e.key === 'Escape') els.vertexAnglePopover.hidden = true;
});
document.getElementById('btnVaClose').addEventListener('click', () => {
  els.vertexAnglePopover.hidden = true;
});
document.querySelectorAll('[data-va-preset]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const shape = state.shapes.find((s) => s.id === state.selectedShapeId && !s.excluded);
    const deg = parseFloat(btn.getAttribute('data-va-preset'));
    if (shape && state.selectedVertexIdx !== null && !Number.isNaN(deg)) {
      setVertexAngleDeg(shape, state.selectedVertexIdx, deg);
    }
  });
});

// Pan mode buttons on both viewports
els.btnImgPanMode.addEventListener('click', () => {
  state.imgPanMode = !state.imgPanMode;
  els.btnImgPanMode.classList.toggle('active', state.imgPanMode);
  els.imageStageWrapper.classList.toggle('pan-mode', state.imgPanMode);
});
els.btnDxfPanMode.addEventListener('click', () => {
  state.dxfPanMode = !state.dxfPanMode;
  els.btnDxfPanMode.classList.toggle('active', state.dxfPanMode);
  els.dxfStageWrapper.classList.toggle('pan-mode', state.dxfPanMode);
});

// Allow right-click drag panning without browser context menu on both CAD viewports
els.imageOverlaySvg.addEventListener('contextmenu', (e) => e.preventDefault());
els.dxfViewerSvg.addEventListener('contextmenu', (e) => e.preventDefault());

// Sample links
document.querySelectorAll('[data-sample]').forEach((btn) => {
  btn.addEventListener('click', () => loadSample(btn.getAttribute('data-sample')));
});

// Quick Settings controls (OUTSIDE Advanced)
let detectDebounce = null;
function scheduleRedetect() {
  clearTimeout(detectDebounce);
  detectDebounce = setTimeout(() => runDetection(), 60);
}

els.btnQuickAuto90.addEventListener('click', () => {
  state.rectify90 = !state.rectify90;
  savePersistedSettings();
  runDetection();
});

els.btnQuickAutoCircle.addEventListener('click', () => {
  state.autoCircle = !state.autoCircle;
  savePersistedSettings();
  runDetection();
});

els.btnQuickArcsLines.addEventListener('click', () => {
  state.arcsAndLines = !state.arcsAndLines;
  savePersistedSettings();
  runDetection();
});

els.sliderFidelity.addEventListener('input', () => {
  state.fidelity = parseInt(els.sliderFidelity.value, 10);
  els.valFidelity.textContent = `${state.fidelity} / 10`;
  savePersistedSettings();
  scheduleRedetect();
});

els.sliderMinAngle.addEventListener('input', () => {
  state.minCurveAngleDeg = parseInt(els.sliderMinAngle.value, 10);
  els.valMinAngle.textContent = `${state.minCurveAngleDeg}°`;
  savePersistedSettings();
  scheduleRedetect();
});

els.sliderClosing.addEventListener('input', () => {
  state.closing = parseInt(els.sliderClosing.value, 10);
  els.valClosing.textContent = `${state.closing} px`;
  savePersistedSettings();
  scheduleRedetect();
});

// Control Point & Delete buttons
els.btnToolAddPoint.addEventListener('click', () => {
  state.activeTool = state.activeTool === 'addPoint' ? 'select' : 'addPoint';
  els.perspectiveBar.hidden = true;
  els.quickMeasurePopover.hidden = true;
  els.vertexAnglePopover.hidden = true;
  syncToolModeUI();
  renderLeftImageCanvasAndOverlay();
});

document.getElementById('btnCancelToolMode').addEventListener('click', () => {
  state.activeTool = 'select';
  syncToolModeUI();
  renderLeftImageCanvasAndOverlay();
});

els.btnDeleteSelected.addEventListener('click', () => {
  const selShape = state.shapes.find((s) => s.id === state.selectedShapeId && !s.excluded);
  if (selShape && !selShape.circlePx && state.selectedVertexIdx !== null) {
    deleteControlPoint(selShape, state.selectedVertexIdx);
  } else {
    deleteSelectedShape();
  }
});

// Advanced mode & tools
document.getElementById('btnModeSketch').addEventListener('click', () => {
  state.detectionMode = 'sketch';
  state.activeTool = 'select';
  els.perspectiveBar.hidden = true;
  savePersistedSettings();
  syncToolModeUI();
  runDetection();
});

document.getElementById('btnModeSolid').addEventListener('click', () => {
  state.detectionMode = 'solid';
  state.activeTool = 'select';
  els.perspectiveBar.hidden = true;
  savePersistedSettings();
  syncToolModeUI();
  runDetection();
});

document.getElementById('btnToolRuler').addEventListener('click', () => {
  if (!state.workingCanvas) return;
  state.activeTool = state.activeTool === 'ruler' ? 'select' : 'ruler';
  state.rulerDraftP1 = null;
  state.rulerMousePt = null;
  els.perspectiveBar.hidden = true;
  els.quickMeasurePopover.hidden = true;
  syncToolModeUI();
  renderLeftImageCanvasAndOverlay();
});

document.getElementById('btnClearRuler').addEventListener('click', () => {
  state.calibRef = null;
  state.calibrated = false;
  state.mmPerPx = 1;
  state.rulerDraftP1 = null;
  state.shapes.forEach((s) => {
    s.lockedAxes = { w: false, h: false, d: false, edges: {} };
  });
  els.quickMeasurePopover.hidden = true;
  updateAllViews();
});

document.getElementById('btnToolPerspective').addEventListener('click', () => {
  if (!state.workingCanvas) return;
  if (state.activeTool === 'perspective') {
    state.activeTool = 'select';
    els.perspectiveBar.hidden = true;
  } else {
    state.activeTool = 'perspective';
    const w = state.workingCanvas.width;
    const h = state.workingCanvas.height;
    const padX = w * 0.08;
    const padY = h * 0.08;
    state.perspCorners = [
      [padX, padY],
      [w - padX, padY],
      [w - padX, h - padY],
      [padX, h - padY]
    ];
    els.perspectiveBar.hidden = false;
    els.quickMeasurePopover.hidden = true;
  }
  syncToolModeUI();
  renderLeftImageCanvasAndOverlay();
});

document.getElementById('btnApplyPerspective').addEventListener('click', () => {
  if (!state.workingCanvas || !state.perspCorners) return;
  state.workingCanvas = warpPerspectiveCanvas(state.workingCanvas, state.perspCorners);
  state.activeTool = 'select';
  state.perspCorners = null;
  state.imgZoom = 1;
  state.imgPan = [0, 0];
  els.perspectiveBar.hidden = true;
  syncToolModeUI();
  runDetection();
  showToast(t('toastPerspApplied'));
});

document.getElementById('btnResetPerspective').addEventListener('click', () => {
  if (!state.rawSourceCanvas) return;
  state.workingCanvas = state.rawSourceCanvas;
  state.activeTool = 'select';
  state.perspCorners = null;
  els.perspectiveBar.hidden = true;
  syncToolModeUI();
  runDetection();
});

document.getElementById('btnCancelPerspective').addEventListener('click', () => {
  state.activeTool = 'select';
  state.perspCorners = null;
  els.perspectiveBar.hidden = true;
  syncToolModeUI();
  renderLeftImageCanvasAndOverlay();
});

// Calibration inputs
document.getElementById('btnApplyCalibration').addEventListener('click', () => {
  applyCalibrationFromValue(els.inputRealMeasure.value);
});
els.inputRealMeasure.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') applyCalibrationFromValue(els.inputRealMeasure.value);
});
els.selectUnit.addEventListener('change', () => {
  state.unit = els.selectUnit.value;
  if (els.qmUnitSelect) els.qmUnitSelect.value = state.unit;
  savePersistedSettings();
});
if (els.qmUnitSelect) {
  els.qmUnitSelect.addEventListener('change', () => {
    state.unit = els.qmUnitSelect.value;
    els.selectUnit.value = state.unit;
    savePersistedSettings();
  });
}
document.getElementById('btnQmApply').addEventListener('click', () => {
  applyCalibrationFromValue(els.qmInput.value);
});
els.qmInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') applyCalibrationFromValue(els.qmInput.value);
  if (e.key === 'Escape') els.quickMeasurePopover.hidden = true;
});
document.getElementById('btnQmClose').addEventListener('click', () => {
  els.quickMeasurePopover.hidden = true;
});

// Advanced sliders & checkboxes
els.sliderSensitivity.addEventListener('input', () => {
  state.sensitivity = parseInt(els.sliderSensitivity.value, 10);
  els.valSensitivity.textContent = String(state.sensitivity);
  savePersistedSettings();
  scheduleRedetect();
});
els.sliderMinArea.addEventListener('input', () => {
  state.minAreaPct = parseFloat(els.sliderMinArea.value);
  els.valMinArea.textContent = `${state.minAreaPct.toFixed(2)}%`;
  savePersistedSettings();
  scheduleRedetect();
});
els.chkAutoLevel.addEventListener('change', () => {
  state.autoLevel = els.chkAutoLevel.checked;
  savePersistedSettings();
  runDetection();
});
els.chkInvert.addEventListener('change', () => {
  state.invert = els.chkInvert.checked;
  savePersistedSettings();
  runDetection();
});
els.chkShowMask.addEventListener('change', () => {
  state.showImgMask = els.chkShowMask.checked;
  document.getElementById('btnImgToggleMask').classList.toggle('active', state.showImgMask);
  renderLeftImageCanvasAndOverlay();
});
els.chkToggleHoleAdv.addEventListener('change', () => {
  const shape = state.shapes.find((s) => s.id === state.selectedShapeId && !s.excluded);
  if (shape) {
    shape.isHole = els.chkToggleHoleAdv.checked;
    shape.color = shape.isHole ? '#C83228' : '#1B4D89';
    updateAllViews();
  }
});
document.getElementById('btnRedetect').addEventListener('click', () => runDetection());

document.getElementById('btnResetAll').addEventListener('click', () => {
  state.detectionMode = 'sketch';
  state.sensitivity = 14;
  state.closing = 2;
  state.fidelity = 5;
  state.minCurveAngleDeg = 10;
  state.minAreaPct = 0.15;
  state.rectify90 = true;
  state.autoCircle = true;
  state.arcsAndLines = false;
  state.autoLevel = true;
  state.invert = false;
  state.showImgMask = false;
  state.activeTool = 'select';
  state.deletedRegions = [];
  els.sliderSensitivity.value = '14';
  els.valSensitivity.textContent = '14';
  els.sliderClosing.value = '2';
  els.valClosing.textContent = '2 px';
  els.sliderFidelity.value = '5';
  els.valFidelity.textContent = '5 / 10';
  els.sliderMinAngle.value = '10';
  els.valMinAngle.textContent = '10°';
  els.sliderMinArea.value = '0.15';
  els.valMinArea.textContent = '0.15%';
  els.chkAutoLevel.checked = true;
  els.chkInvert.checked = false;
  els.chkShowMask.checked = false;
  document.getElementById('btnImgToggleMask').classList.remove('active');
  try {
    window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
  } catch {}
  syncToolModeUI();
  if (state.rawSourceCanvas) {
    state.workingCanvas = state.rawSourceCanvas;
    runDetection();
  }
});

// Left viewport overlay toggles & zoom
document.getElementById('btnImgToggleOverlay').addEventListener('click', (e) => {
  state.showImgOverlay = !state.showImgOverlay;
  e.currentTarget.classList.toggle('active', state.showImgOverlay);
  renderLeftImageCanvasAndOverlay();
});
document.getElementById('btnImgToggleMask').addEventListener('click', (e) => {
  state.showImgMask = !state.showImgMask;
  els.chkShowMask.checked = state.showImgMask;
  e.currentTarget.classList.toggle('active', state.showImgMask);
  renderLeftImageCanvasAndOverlay();
});
document.getElementById('btnImgToggleMeasure').addEventListener('click', (e) => {
  state.showImgMeasure = !state.showImgMeasure;
  e.currentTarget.classList.toggle('active', state.showImgMeasure);
  renderLeftImageCanvasAndOverlay();
});

document.getElementById('btnImgZoomIn').addEventListener('click', () => {
  state.imgZoom = Math.min(6, state.imgZoom * 1.25);
  renderLeftImageCanvasAndOverlay();
});
document.getElementById('btnImgZoomOut').addEventListener('click', () => {
  state.imgZoom = Math.max(0.35, state.imgZoom / 1.25);
  renderLeftImageCanvasAndOverlay();
});
document.getElementById('btnImgZoomFit').addEventListener('click', () => {
  state.imgZoom = 1;
  state.imgPan = [0, 0];
  renderLeftImageCanvasAndOverlay();
});

// Left viewport pointer & MULTI-TOUCH PINCH-ZOOM interactions
// - 2 fingers: smooth pinch-to-zoom + simultaneous 2-finger pan anchored right between fingers!
// - 1 finger / mouse drag (>= threshold): pans smoothly even over shapes, edges, or pills!
// - Quick tap / click (< threshold): edits vertex angle, dimension pill, edge length, or selects shape!
let imgPanState = null;
const imgPointers = new Map(); // pointerId -> { x, y }
let imgPinchState = null;      // { startDist, startZoom, anchorImg }
let imgWasPinching = false;

function beginImgPinch() {
  if (!state.workingCanvas || imgPointers.size < 2) return;
  const pts = Array.from(imgPointers.values());
  const rect = els.imageStageWrapper.getBoundingClientRect();
  const midX = (pts[0].x + pts[1].x) * 0.5 - rect.left;
  const midY = (pts[0].y + pts[1].y) * 0.5 - rect.top;
  const startDist = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
  imgPinchState = {
    startDist,
    startZoom: state.imgZoom,
    anchorImg: screenToImg(midX, midY)
  };
  imgWasPinching = true;
  imgPanState = null;
  els.quickMeasurePopover.hidden = true;
  els.vertexAnglePopover.hidden = true;
}

els.imageOverlaySvg.addEventListener('dblclick', (e) => {
  if (!state.workingCanvas) return;
  const vHandle = e.target.closest('[data-vertex-shape]');
  if (vHandle) {
    const sid = vHandle.getAttribute('data-vertex-shape');
    const vIdx = parseInt(vHandle.getAttribute('data-vertex-idx'), 10);
    const shape = state.shapes.find((s) => s.id === sid);
    if (shape) deleteControlPoint(shape, vIdx);
    return;
  }
  const edgeEl = e.target.closest('[data-edge-shape]');
  if (edgeEl) {
    const rect = els.imageStageWrapper.getBoundingClientRect();
    const imgPt = screenToImg(e.clientX - rect.left, e.clientY - rect.top);
    const sid = edgeEl.getAttribute('data-edge-shape');
    const eIdx = parseInt(edgeEl.getAttribute('data-edge-idx'), 10);
    const shape = state.shapes.find((s) => s.id === sid);
    if (shape) addControlPointOnEdge(shape, eIdx, imgPt);
    return;
  }
  // Double-tap / double-click on empty area resets zoom to fit full screen
  state.imgZoom = 1;
  state.imgPan = [0, 0];
  renderLeftImageCanvasAndOverlay();
});

els.imageOverlaySvg.addEventListener('pointerdown', (e) => {
  if (!state.workingCanvas) return;
  const rect = els.imageStageWrapper.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;

  imgPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try {
    els.imageOverlaySvg.setPointerCapture(e.pointerId);
  } catch {}

  // Multi-touch 2-finger pinch-zoom + pan!
  if (imgPointers.size >= 2) {
    beginImgPinch();
    return;
  }
  imgWasPinching = false;

  // Immediate pan with Right-click (2), Middle-click (1), Space+drag, or MOVER toggle
  if (e.button === 1 || e.button === 2 || state.imgPanMode || state.spacePanHeld) {
    imgPanState = {
      startX: e.clientX,
      startY: e.clientY,
      sx,
      sy,
      pointerType: e.pointerType,
      origPan: [...state.imgPan],
      moved: true,
      tapAction: null,
      forcePan: true
    };
    return;
  }

  // Perspective corner drag
  if (state.activeTool === 'perspective') {
    const handle = e.target.closest('[data-persp-idx]');
    if (handle) {
      state.draggingPerspIdx = parseInt(handle.getAttribute('data-persp-idx'), 10);
      return;
    }
  }

  // 2-Point Ruler Clicks
  if (state.activeTool === 'ruler') {
    let pt = screenToImg(sx, sy);
    if (!state.rulerDraftP1) {
      state.rulerDraftP1 = pt;
      state.rulerMousePt = pt;
      renderLeftImageCanvasAndOverlay();
    } else {
      if (e.shiftKey) {
        const dx = Math.abs(pt[0] - state.rulerDraftP1[0]);
        const dy = Math.abs(pt[1] - state.rulerDraftP1[1]);
        pt = dx >= dy ? [pt[0], state.rulerDraftP1[1]] : [state.rulerDraftP1[0], pt[1]];
      }
      const p1 = state.rulerDraftP1;
      const p2 = pt;
      const pxLen = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      if (pxLen > 4) {
        state.calibRef = {
          type: 'ruler',
          p1,
          p2,
          pxLen,
          label: `${t('tabRuler')} (${pxLen.toFixed(0)} px)`
        };
        state.rulerDraftP1 = null;
        state.rulerMousePt = null;
        state.activeTool = 'select';
        syncToolModeUI();
        updateAllViews();
        showQuickMeasurePopoverAtImagePt([(p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5]);
      }
    }
    return;
  }

  // Determine what element was tapped (executed on pointerup ONLY if user didn't drag-pan or 2-finger pinch!)
  let tapAction = null;
  const vHandle = e.target.closest('[data-vertex-shape]');
  const pill = !vHandle ? e.target.closest('[data-pill-shape]') : null;
  const edgeEl = !vHandle && !pill ? e.target.closest('[data-edge-shape]') : null;
  const shapeEl = !vHandle && !pill && !edgeEl ? e.target.closest('[data-img-shape-id]') : null;

  if (vHandle) {
    tapAction = {
      kind: 'vertex',
      sid: vHandle.getAttribute('data-vertex-shape'),
      vIdx: parseInt(vHandle.getAttribute('data-vertex-idx'), 10)
    };
  } else if (state.activeTool === 'addPoint' && edgeEl) {
    tapAction = {
      kind: 'addPoint',
      sid: edgeEl.getAttribute('data-edge-shape'),
      eIdx: parseInt(edgeEl.getAttribute('data-edge-idx'), 10),
      sx,
      sy
    };
  } else if (pill) {
    tapAction = {
      kind: 'pill',
      sid: pill.getAttribute('data-pill-shape'),
      eIdx: parseInt(pill.getAttribute('data-pill-edge'), 10) || 0
    };
  } else if (edgeEl) {
    tapAction = {
      kind: 'edge',
      sid: edgeEl.getAttribute('data-edge-shape'),
      eIdx: parseInt(edgeEl.getAttribute('data-edge-idx'), 10) || 0
    };
  } else if (shapeEl) {
    tapAction = {
      kind: 'shape',
      sid: shapeEl.getAttribute('data-img-shape-id')
    };
  }

  imgPanState = {
    startX: e.clientX,
    startY: e.clientY,
    sx,
    sy,
    pointerType: e.pointerType,
    origPan: [...state.imgPan],
    moved: false,
    tapAction,
    forcePan: false
  };
});

els.imageOverlaySvg.addEventListener('pointermove', (e) => {
  if (!state.workingCanvas) return;
  if (imgPointers.has(e.pointerId)) {
    imgPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  const rect = els.imageStageWrapper.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;

  // Live 2-finger pinch-to-zoom + simultaneous 2-finger pan!
  if (imgPointers.size >= 2 && imgPinchState) {
    const pts = Array.from(imgPointers.values());
    const curMidX = (pts[0].x + pts[1].x) * 0.5 - rect.left;
    const curMidY = (pts[0].y + pts[1].y) * 0.5 - rect.top;
    const curDist = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));

    const newZoom = Math.max(0.35, Math.min(10, imgPinchState.startZoom * (curDist / imgPinchState.startDist)));
    state.imgZoom = newZoom;

    const cw = els.imageStageWrapper.clientWidth || 600;
    const ch = els.imageStageWrapper.clientHeight || 500;
    const iw = state.workingCanvas.width;
    const ih = state.workingCanvas.height;
    const isPhoneUi = cw <= 980 || (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches);
  const pad = isPhoneUi ? 8 : 32;
    const fitScale = Math.max(0.05, Math.min((cw - pad) / iw, (ch - pad) / ih));
    const newScale = fitScale * newZoom;

    state.imgPan = [
      curMidX - (cw - iw * newScale) * 0.5 - imgPinchState.anchorImg[0] * newScale,
      curMidY - (ch - ih * newScale) * 0.5 - imgPinchState.anchorImg[1] * newScale
    ];
    renderLeftImageCanvasAndOverlay();
    return;
  }

  if (state.draggingPerspIdx >= 0 && state.perspCorners) {
    const pt = screenToImg(sx, sy);
    state.perspCorners[state.draggingPerspIdx] = [
      Math.max(0, Math.min(state.workingCanvas.width, pt[0])),
      Math.max(0, Math.min(state.workingCanvas.height, pt[1]))
    ];
    renderLeftImageCanvasAndOverlay();
    return;
  }

  if (state.activeTool === 'ruler' && state.rulerDraftP1) {
    let pt = screenToImg(sx, sy);
    if (e.shiftKey) {
      const dx = Math.abs(pt[0] - state.rulerDraftP1[0]);
      const dy = Math.abs(pt[1] - state.rulerDraftP1[1]);
      pt = dx >= dy ? [pt[0], state.rulerDraftP1[1]] : [state.rulerDraftP1[0], pt[1]];
    }
    state.rulerMousePt = pt;
    renderLeftImageCanvasAndOverlay();
    return;
  }

  if (imgPanState && !imgWasPinching) {
    const dx = e.clientX - imgPanState.startX;
    const dy = e.clientY - imgPanState.startY;
    const moveThresh = imgPanState.pointerType === 'touch' ? 8 : 5;
    if (!imgPanState.moved && Math.hypot(dx, dy) >= moveThresh) {
      imgPanState.moved = true;
      els.quickMeasurePopover.hidden = true;
      els.vertexAnglePopover.hidden = true;
    }
    if (imgPanState.moved) {
      state.imgPan = [imgPanState.origPan[0] + dx, imgPanState.origPan[1] + dy];
      renderLeftImageCanvasAndOverlay();
    }
  }
});

function handleImgPointerEnd(e) {
  imgPointers.delete(e.pointerId);
  if (imgPointers.size < 2) {
    imgPinchState = null;
  }

  if (imgWasPinching) {
    if (imgPointers.size === 0) imgWasPinching = false;
    imgPanState = null;
    state.draggingPerspIdx = -1;
    return;
  }

  if (imgPanState) {
    const ps = imgPanState;
    imgPanState = null;
    if (!ps.moved && !ps.forcePan) {
      const act = ps.tapAction;
      if (!act) {
        state.selectedVertexIdx = null;
        els.quickMeasurePopover.hidden = true;
        els.vertexAnglePopover.hidden = true;
        renderLeftImageCanvasAndOverlay();
      } else if (act.kind === 'vertex') {
        const shape = state.shapes.find((s) => s.id === act.sid);
        if (shape && !shape.circlePx) {
          state.selectedShapeId = act.sid;
          state.selectedVertexIdx = act.vIdx;
          els.quickMeasurePopover.hidden = true;
          renderLeftImageCanvasAndOverlay();
          showVertexAnglePopover(shape, act.vIdx);
        }
      } else if (act.kind === 'addPoint') {
        const shape = state.shapes.find((s) => s.id === act.sid);
        if (shape) addControlPointOnEdge(shape, act.eIdx, screenToImg(act.sx, act.sy));
      } else if (act.kind === 'pill') {
        if (act.sid === '__ruler__' && state.calibRef) {
          showQuickMeasurePopoverAtImagePt([
            (state.calibRef.p1[0] + state.calibRef.p2[0]) * 0.5,
            (state.calibRef.p1[1] + state.calibRef.p2[1]) * 0.5
          ]);
        } else {
          const shape = state.shapes.find((s) => s.id === act.sid);
          if (shape) {
            state.selectedShapeId = shape.id;
            state.selectedVertexIdx = null;
            selectEdgeCalibrationForShape(shape, act.eIdx, true);
            updateAllViews();
          }
        }
      } else if (act.kind === 'edge') {
        const shape = state.shapes.find((s) => s.id === act.sid);
        if (shape) {
          state.selectedShapeId = shape.id;
          state.selectedVertexIdx = null;
          selectEdgeCalibrationForShape(shape, act.eIdx, true);
          updateAllViews();
        }
      } else if (act.kind === 'shape') {
        const shape = state.shapes.find((s) => s.id === act.sid);
        if (shape) {
          state.selectedShapeId = shape.id;
          state.selectedVertexIdx = null;
          els.vertexAnglePopover.hidden = true;
          if (shape.circlePx) selectEdgeCalibrationForShape(shape, 0, true);
          updateAllViews();
        }
      }
    }
  }
  state.draggingPerspIdx = -1;
}

// Prevent iOS Safari native page-pinch hijack inside interactive CAD stages
[els.imageStageWrapper, els.dxfStageWrapper].forEach((wrap) => {
  if (!wrap) return;
  wrap.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
  wrap.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });
});

els.imageOverlaySvg.addEventListener('pointerup', handleImgPointerEnd);
els.imageOverlaySvg.addEventListener('pointercancel', handleImgPointerEnd);

els.imageStageWrapper.addEventListener(
  'wheel',
  (e) => {
    if (!state.workingCanvas) return;
    e.preventDefault();
    const rect = els.imageStageWrapper.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const before = screenToImg(mx, my);
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    state.imgZoom = Math.max(0.35, Math.min(8, state.imgZoom * factor));
    const afterScreen = imgToScreen(before[0], before[1]);
    state.imgPan = [state.imgPan[0] + (mx - afterScreen[0]), state.imgPan[1] + (my - afterScreen[1])];
    renderLeftImageCanvasAndOverlay();
  },
  { passive: false }
);

// Right DXF Viewport Layer Toggles, Selection, Pan & Zoom
document.getElementById('btnDxfLayerExt').addEventListener('click', (e) => {
  state.dxfLayerExt = !state.dxfLayerExt;
  e.currentTarget.classList.toggle('active', state.dxfLayerExt);
  savePersistedSettings();
  renderRightDxfViewport();
});
document.getElementById('btnDxfLayerHoles').addEventListener('click', (e) => {
  state.dxfLayerHoles = !state.dxfLayerHoles;
  e.currentTarget.classList.toggle('active', state.dxfLayerHoles);
  savePersistedSettings();
  renderRightDxfViewport();
});
document.getElementById('btnDxfLayerDims').addEventListener('click', (e) => {
  state.dxfLayerDims = !state.dxfLayerDims;
  e.currentTarget.classList.toggle('active', state.dxfLayerDims);
  savePersistedSettings();
  renderRightDxfViewport();
});
document.getElementById('btnDxfLayerBoard').addEventListener('click', (e) => {
  state.dxfLayerBoard = !state.dxfLayerBoard;
  e.currentTarget.classList.toggle('active', state.dxfLayerBoard);
  savePersistedSettings();
  renderRightDxfViewport();
});
document.getElementById('btnDxfToggleGrid').addEventListener('click', (e) => {
  state.dxfShowGrid = !state.dxfShowGrid;
  e.currentTarget.classList.toggle('active', state.dxfShowGrid);
  savePersistedSettings();
  renderRightDxfViewport();
});

document.getElementById('btnDxfZoomIn').addEventListener('click', () => {
  state.dxfZoom = Math.min(8, state.dxfZoom * 1.25);
  renderRightDxfViewport();
});
document.getElementById('btnDxfZoomOut').addEventListener('click', () => {
  state.dxfZoom = Math.max(0.3, state.dxfZoom / 1.25);
  renderRightDxfViewport();
});
document.getElementById('btnDxfZoomFit').addEventListener('click', () => {
  state.dxfZoom = 1;
  state.dxfPan = [0, 0];
  renderRightDxfViewport();
});

// Right DXF viewport: 2-finger pinch-zoom + 1-finger drag pan + tap to select!
let dxfPanState = null;
const dxfPointers = new Map();
let dxfPinchState = null;
let dxfWasPinching = false;

els.dxfViewerSvg.addEventListener('pointerdown', (e) => {
  dxfPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try {
    els.dxfViewerSvg.setPointerCapture(e.pointerId);
  } catch {}

  if (dxfPointers.size >= 2) {
    const pts = Array.from(dxfPointers.values());
    dxfPinchState = {
      startDist: Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)),
      startZoom: state.dxfZoom,
      prevMidX: (pts[0].x + pts[1].x) * 0.5,
      prevMidY: (pts[0].y + pts[1].y) * 0.5
    };
    dxfWasPinching = true;
    dxfPanState = null;
    return;
  }
  dxfWasPinching = false;

  const isForcePan = e.button === 1 || e.button === 2 || state.dxfPanMode || state.spacePanHeld;
  const hit = !isForcePan ? e.target.closest('[data-shape-id]') : null;
  dxfPanState = {
    startX: e.clientX,
    startY: e.clientY,
    pointerType: e.pointerType,
    origPan: [...state.dxfPan],
    moved: isForcePan,
    clickedShapeId: hit ? hit.getAttribute('data-shape-id') : null,
    forcePan: isForcePan
  };
});

els.dxfViewerSvg.addEventListener('pointermove', (e) => {
  if (dxfPointers.has(e.pointerId)) {
    dxfPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  if (dxfPointers.size >= 2 && dxfPinchState) {
    const pts = Array.from(dxfPointers.values());
    const curMidX = (pts[0].x + pts[1].x) * 0.5;
    const curMidY = (pts[0].y + pts[1].y) * 0.5;
    const curDist = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
    state.dxfZoom = Math.max(0.3, Math.min(10, dxfPinchState.startZoom * (curDist / dxfPinchState.startDist)));

    const vb = els.dxfViewerSvg.viewBox.baseVal;
    const rect = els.dxfViewerSvg.getBoundingClientRect();
    if (rect.width && rect.height) {
      const dxWorld = ((curMidX - dxfPinchState.prevMidX) / rect.width) * vb.width;
      const dyWorld = ((curMidY - dxfPinchState.prevMidY) / rect.height) * vb.height;
      state.dxfPan = [state.dxfPan[0] - dxWorld, state.dxfPan[1] - dyWorld];
    }
    dxfPinchState.prevMidX = curMidX;
    dxfPinchState.prevMidY = curMidY;
    renderRightDxfViewport();
    return;
  }

  if (!dxfPanState || dxfWasPinching) return;
  const dxPx = e.clientX - dxfPanState.startX;
  const dyPx = e.clientY - dxfPanState.startY;
  const thresh = dxfPanState.pointerType === 'touch' ? 8 : 5;
  if (!dxfPanState.moved && Math.hypot(dxPx, dyPx) >= thresh) {
    dxfPanState.moved = true;
  }
  if (!dxfPanState.moved) return;
  const vb = els.dxfViewerSvg.viewBox.baseVal;
  const rect = els.dxfViewerSvg.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const dxWorld = (dxPx / rect.width) * vb.width;
  const dyWorld = (dyPx / rect.height) * vb.height;
  state.dxfPan = [dxfPanState.origPan[0] - dxWorld, dxfPanState.origPan[1] - dyWorld];
  renderRightDxfViewport();
});

function handleDxfPointerEnd(e) {
  dxfPointers.delete(e.pointerId);
  if (dxfPointers.size < 2) dxfPinchState = null;
  if (dxfWasPinching) {
    if (dxfPointers.size === 0) dxfWasPinching = false;
    dxfPanState = null;
    return;
  }
  if (!dxfPanState) return;
  const ps = dxfPanState;
  dxfPanState = null;
  if (!ps.moved && !ps.forcePan && ps.clickedShapeId) {
    state.selectedShapeId = ps.clickedShapeId;
    state.selectedVertexIdx = null;
    updateAllViews();
  }
}

els.dxfViewerSvg.addEventListener('pointerup', handleDxfPointerEnd);
els.dxfViewerSvg.addEventListener('pointercancel', handleDxfPointerEnd);

els.dxfStageWrapper.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    state.dxfZoom = Math.max(0.3, Math.min(8, state.dxfZoom * factor));
    renderRightDxfViewport();
  },
  { passive: false }
);

// Language Switcher
document.querySelectorAll('.lang-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.lang-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.lang = btn.getAttribute('data-lang');
    savePersistedSettings();
    applyI18n();
  });
});

// Download & SHARE DXF buttons (Desktop + Mobile Bottom Bar)
document.getElementById('btnTopDownloadDxf').addEventListener('click', downloadCurrentDxf);
document.getElementById('btnSidebarDownloadDxf').addEventListener('click', downloadCurrentDxf);
document.getElementById('btnModalDownloadDxf').addEventListener('click', downloadCurrentDxf);
document.getElementById('btnPlanDownloadDxf').addEventListener('click', downloadCurrentDxf);
document.getElementById('btnTopShareDxf').addEventListener('click', openExportShareModal);
document.getElementById('btnSidebarShareDxf').addEventListener('click', openExportShareModal);

const exportShareModalEl = document.getElementById('exportShareModal');
document.getElementById('btnCloseExportModal').addEventListener('click', () => {
  if (exportShareModalEl) exportShareModalEl.hidden = true;
});
document.getElementById('btnExpShareApp').addEventListener('click', shareDxfToDeviceApp);
document.getElementById('btnExpSaveDxf').addEventListener('click', saveDxfWithLocationPicker);
document.getElementById('btnExpPdf').addEventListener('click', () => {
  if (exportShareModalEl) exportShareModalEl.hidden = true;
  openPlanPdfModal();
});
if (exportShareModalEl) {
  exportShareModalEl.addEventListener('click', (e) => {
    if (e.target === exportShareModalEl) exportShareModalEl.hidden = true;
  });
}

// Mobile Ultra-Minimal Bottom Bar, Hidden Settings Sheet & Left Toggle Dot ("bolita")
function setMobileSheetOpen(open) {
  state.mobileSheetOpen = Boolean(open);
  if (els.appSidebar) els.appSidebar.classList.toggle('mob-open', state.mobileSheetOpen);
  if (els.mobileSheetBackdrop) els.mobileSheetBackdrop.hidden = !state.mobileSheetOpen;
  if (els.btnMobSettings) els.btnMobSettings.classList.toggle('active', state.mobileSheetOpen);
}

if (els.btnMobPhotoDot) {
  els.btnMobPhotoDot.addEventListener('click', () => {
    state.mobCleanCadMode = !state.mobCleanCadMode;
    els.btnMobPhotoDot.classList.toggle('cad-only', state.mobCleanCadMode);
    els.btnMobPhotoDot.setAttribute('aria-pressed', state.mobCleanCadMode ? 'true' : 'false');
    renderLeftImageCanvasAndOverlay();
  });
}

document.getElementById('btnMobUpload').addEventListener('click', () => {
  setMobileSheetOpen(false);
  els.fileInputImage.click();
});
document.getElementById('btnMobShare').addEventListener('click', openExportShareModal);
document.getElementById('btnMobSettings').addEventListener('click', () => {
  setMobileSheetOpen(!state.mobileSheetOpen);
});
document.getElementById('btnCloseMobSheet').addEventListener('click', () => {
  setMobileSheetOpen(false);
});
if (els.mobileSheetBackdrop) {
  els.mobileSheetBackdrop.addEventListener('click', () => setMobileSheetOpen(false));
}
if (els.fileInputCamera) {
  els.fileInputCamera.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) handleImageFile(e.target.files[0]);
    e.target.value = '';
  });
}

// Plan Modal
document.getElementById('btnOpenPlanModal').addEventListener('click', openPlanPdfModal);
document.getElementById('btnClosePlanModal').addEventListener('click', () => (els.planModal.hidden = true));
document.getElementById('btnPrintPlanPdf').addEventListener('click', () => window.print());

// DXF Inspector & External DXF Verifier Modal
document.getElementById('btnOpenDxfModal').addEventListener('click', openDxfInspectorModal);
document.getElementById('btnCloseDxfModal').addEventListener('click', () => (els.dxfModal.hidden = true));

document.getElementById('selectDxfEntityType').addEventListener('change', (e) => {
  state.dxfEntityType = e.target.value;
  savePersistedSettings();
  openDxfInspectorModal();
});
document.getElementById('selectDxfOrigin').addEventListener('change', (e) => {
  state.dxfOriginMode = e.target.value;
  savePersistedSettings();
  updateAllViews();
  openDxfInspectorModal();
});
document.getElementById('chkDxfIncludeLabels').addEventListener('change', (e) => {
  state.dxfIncludeLabels = e.target.checked;
  savePersistedSettings();
  openDxfInspectorModal();
});
document.getElementById('chkDxfIncludeBoard').addEventListener('change', (e) => {
  state.dxfIncludeBoard = e.target.checked;
  savePersistedSettings();
  openDxfInspectorModal();
});

document.getElementById('btnCopyDxfCode').addEventListener('click', () => {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(els.textareaDxfPreview.value).then(() => showToast(t('toastCopied')));
  }
});

function loadExternalDxfFile(file) {
  const reader = new FileReader();
  reader.onload = (ev) => {
    const parsedShapes = parseDxfToShapes(ev.target.result);
    if (parsedShapes.length === 0) {
      showToast(t('toastNoShapes'));
      return;
    }
    state.shapes = parsedShapes;
    state.selectedShapeId = parsedShapes[0].id;
    state.calibrated = true;
    state.mmPerPx = 1;
    state.imageName = file.name;
    state.dxfZoom = 1;
    state.dxfPan = [0, 0];
    els.dxfModal.hidden = true;
    updateAllViews();
    showToast(`${t('toastDxfLoaded')}: ${file.name} (${parsedShapes.length})`);
  };
  reader.readAsText(file);
}

document.getElementById('btnLoadExternalDxf').addEventListener('click', () => els.fileInputDxf.click());
els.fileInputDxf.addEventListener('change', (e) => {
  if (e.target.files && e.target.files[0]) loadExternalDxfFile(e.target.files[0]);
  e.target.value = '';
});

[els.planModal, els.dxfModal].forEach((modal) => {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.hidden = true;
  });
});

window.addEventListener('resize', () => {
  renderLeftImageCanvasAndOverlay();
});

// ============================================================================
// 13. INITIAL BOOT
// ============================================================================
loadPersistedSettings();
applyI18n();
syncToolModeUI();
loadSample('squareHole');
