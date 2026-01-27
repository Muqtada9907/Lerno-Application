import CText from "@/components/CustomTextCom";
import { getThemeColors } from "@/theme";
import { forwardRef, useCallback, useImperativeHandle, useMemo, useRef, useState } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import WebView from "react-native-webview";

// Types
interface PDFReaderProps {
  pdfUrl: string;
  className?: string;
  style?: StyleProp<ViewStyle>;
  onPageChange?: (page: number, totalPages: number) => void;
  onZoomChange?: (zoom: number) => void;
  onLoad?: (totalPages: number) => void;
  onError?: (error: string) => void;
  disableMoving?: boolean;
}

interface PDFReaderRef {
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  setZoom: (level: number) => void;
  setResolution: (quality: 'low' | 'medium' | 'high' | 'ultra') => void;
  setDrawingMode: (enabled: boolean) => void;
  setDrawingColor: (color: string) => void;
  clearPageDrawings: () => void;
  undoLastDrawing: () => void;
  getCurrentZoom: () => number;
  goToPage: (pageNumber: number) => void;
  getTotalPages: () => number;
  getCurrentPage: () => number;
  refreshState: () => void;
}

interface PDFMessage {
  type: 'PDF_LOADED' | 'PDF_ERROR' | 'ZOOM_CHANGED' | 'PAGE_CHANGED' | 'LOAD_PROGRESS' | 'STATE_REFRESH';
  zoom?: number;
  page?: number;
  totalPages?: number;
  error?: string;
  progress?: number;
}

const PDFReaderComponent = forwardRef<PDFReaderRef, PDFReaderProps>(({ pdfUrl, className, style, onPageChange, onZoomChange, onLoad, onError, disableMoving }, ref) => {

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadProgress, setLoadProgress] = useState(0);
  const [currentZoom, setCurrentZoom] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [resolution, setResolutionState] = useState<'low' | 'medium' | 'high' | 'ultra'>('high');

  const webViewRef = useRef<WebView>(null);
  const colors = getThemeColors();

  // Resolution quality mapping
  const resolutionScales = {
    low: 1.0,
    medium: 1.5,
    high: 2.0,
    ultra: 2.5
  };

  // Execute JavaScript in WebView
  const executeJS = useCallback((script: string) => {
    webViewRef.current?.injectJavaScript(script);
  }, []);

  // Zoom controls
  const zoomIn = useCallback(() => {
    executeJS(`if (window.zoomPDF) { window.zoomPDF(${Math.min(currentZoom + 0.25, 4)}); }`);
  }, [currentZoom, executeJS]);

  const zoomOut = useCallback(() => {
    executeJS(`if (window.zoomPDF) { window.zoomPDF(${Math.max(currentZoom - 0.25, 0.5)}); }`);
  }, [currentZoom, executeJS]);

  const resetZoom = useCallback(() => {
    executeJS(`if (window.zoomPDF) { window.zoomPDF(1); }`);
  }, [executeJS]);

  const setZoom = useCallback((level: number) => {
    const clampedZoom = Math.max(0.5, Math.min(4, level));
    executeJS(`if (window.zoomPDF) { window.zoomPDF(${clampedZoom}); }`);
  }, [executeJS]);

  const setResolution = useCallback((quality: 'low' | 'medium' | 'high' | 'ultra') => {
    setResolutionState(quality);
    const scale = resolutionScales[quality];
    executeJS(`if (window.setResolution) { window.setResolution(${scale}); }`);
  }, [executeJS]);

  const setDrawingMode = useCallback((enabled: boolean) => {
    executeJS(`if (window.setDrawingMode) { window.setDrawingMode(${enabled}); }`);
  }, [executeJS]);

  const setDrawingColor = useCallback((color: string) => {
    executeJS(`if (window.setDrawingColor) { window.setDrawingColor('${color}'); }`);
  }, [executeJS]);

  const clearPageDrawings = useCallback(() => {
    executeJS(`if (window.clearPageDrawings) { window.clearPageDrawings(); }`);
  }, [executeJS]);

  const undoLastDrawing = useCallback(() => {
    executeJS(`if (window.undoLastDrawing) { window.undoLastDrawing(); }`);
  }, [executeJS]);

  const goToPage = useCallback((pageNumber: number) => {
    executeJS(`if (window.goToPage) { window.goToPage(${pageNumber}); }`);
  }, [executeJS]);

  const getCurrentZoom = useCallback(() => currentZoom, [currentZoom]);
  const getTotalPages = useCallback(() => totalPages, [totalPages]);
  const getCurrentPage = useCallback(() => currentPage, [currentPage]);

  const refreshState = useCallback(() => {
    executeJS(`if (window.refreshState) { window.refreshState(); }`);
  }, [executeJS]);

  // Expose methods via ref
  useImperativeHandle(ref, () => ({
    zoomIn,
    zoomOut,
    resetZoom,
    setZoom,
    setResolution,
    setDrawingMode,
    setDrawingColor,
    clearPageDrawings,
    undoLastDrawing,
    getCurrentZoom,
    goToPage,
    getTotalPages,
    getCurrentPage,
    refreshState
  }), [zoomIn, zoomOut, resetZoom, setZoom, setResolution, setDrawingMode, setDrawingColor, clearPageDrawings, undoLastDrawing, getCurrentZoom, goToPage, getTotalPages, getCurrentPage, refreshState]);

  const htmlContent = useMemo(
    () => `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      -webkit-touch-callout: none;
      -webkit-user-select: none;
      user-select: none;
    }
    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: ${colors.background.primary};
    }
    #viewport {
      width: 100%;
      height: 100%;
      overflow: auto;
      -webkit-overflow-scrolling: touch;
      position: relative;
    }
    #pdf-container {
      min-height: 100%;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 16px 8px;
    }
    .page-wrapper {
      position: relative;
      margin-bottom: 16px;
      background: white;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    canvas.pdf-canvas {
      display: block;
      width: 100% !important;
      height: auto !important;
      margin: 0 auto;
      pointer-events: none;
    }
    canvas.drawing-layer {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: 50;
      pointer-events: none;
      touch-action: none;
    }
    .page-wrapper.drawing-enabled canvas.drawing-layer {
      pointer-events: auto;
      cursor: crosshair;
    }
    .loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100vh;
      color: ${colors.text.primary};
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: 10;
      background: ${colors.background.primary};
    }
    .loading-progress {
      margin-top: 16px;
      font-size: 14px;
      opacity: 0.7;
    }
    .page-number {
      position: absolute;
      top: 8px;
      right: 8px;
      background: rgba(0,0,0,0.7);
      color: white;
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 12px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      z-index: 5;
      pointer-events: none;
    }
  </style>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
</head>
<body>
  <div id="viewport">
    <div id="pdf-container"></div>
  </div>
  <div id="loading" class="loading">
    <div>جاري التحميل...</div>
    <div class="loading-progress" id="progress">0%</div>
  </div>
  <script>
    (function() {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      
      const viewport = document.getElementById('viewport');
      const container = document.getElementById('pdf-container');
      const loadingEl = document.getElementById('loading');
      const progressEl = document.getElementById('progress');
      const pdfUrl = ${JSON.stringify(pdfUrl)};
      
      let pdfDoc = null;
      let currentZoom = 1;
      let baseScaleFactor = 1;
      let resolutionQuality = ${resolutionScales[resolution]};
      let renderedPages = new Map();
      let isRendering = false;
      let scrollTimeout;
      
      // Drawing State
      let isDrawingMode = false;
      let drawingColor = '#000000';
      let drawingLineWidth = 2; 
      let pageAnnotations = new Map(); // pageNum -> Array<{type: 'path', color, width, points: [{x, y}]}>
      
      function postMessage(data) {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify(data));
        }
      }
      
      let lastScrollUpdate = 0;
      
      viewport.addEventListener('scroll', function() {
        if (scrollTimeout) clearTimeout(scrollTimeout);
        
        const now = Date.now();
        // Throttle updates during scroll (max once per 150ms)
        if (now - lastScrollUpdate > 150) {
          updateCurrentPage();
          lastScrollUpdate = now;
        } else {
          // Ensure we capture the final position
          scrollTimeout = setTimeout(updateCurrentPage, 150);
        }
      });
      
      // Prevent scrolling when drawing (doesn't work well on all Androids with pointer-events, but helps)
      viewport.addEventListener('touchmove', function(e) {
        if (isDrawingMode) {
          e.preventDefault();
        }
      }, { passive: false });

      function clearContainer() {
        while (container.firstChild) {
          container.removeChild(container.firstChild);
        }
        renderedPages.clear();
      }
      
      function updateProgress(percent) {
        progressEl.textContent = Math.round(percent) + '%';
        postMessage({ type: 'LOAD_PROGRESS', progress: percent });
      }
      
      function updateCurrentPage() {
        const page = getCurrentPageCalculated();
        if (page > 0) {
          postMessage({ type: 'PAGE_CHANGED', page: page, totalPages: pdfDoc ? pdfDoc.numPages : 0 });
        }
      }

      function getCurrentPageCalculated() {
        if (!pdfDoc || renderedPages.size === 0) return 0;
        
        const viewportCenterY = viewport.clientHeight / 2;
        let closestPage = 1;
        let closestDistance = Infinity;
        
        renderedPages.forEach((wrapper, pageNum) => {
          const rect = wrapper.getBoundingClientRect();
          // rect.top is relative to viewport top
          const pageCenterY = rect.top + rect.height / 2;
          const distance = Math.abs(pageCenterY - viewportCenterY);
          
          if (distance < closestDistance) {
            closestDistance = distance;
            closestPage = pageNum;
          }
        });
        return closestPage;
      }
      
      // Drawing Logic
      function initDrawingCanvas(canvas, pageNum) {
        const ctx = canvas.getContext('2d');
        let isDrawing = false;
        let points = [];
        
        // Load existing annotations
        if (!pageAnnotations.has(pageNum)) {
          pageAnnotations.set(pageNum, []);
        }
        
        function redrawAnnotations() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const annotations = pageAnnotations.get(pageNum) || [];
            
            // We need to scale the stored points (0-1 normalized) to current canvas size
            const w = canvas.width;
            const h = canvas.height;

            annotations.forEach(ann => {
                if (ann.type === 'path') {
                    ctx.beginPath();
                    ctx.strokeStyle = ann.color;
                    ctx.lineWidth = ann.width * (w / 1000); // Scale line width roughly
                    ctx.lineCap = 'round';
                    ctx.lineJoin = 'round';
                    
                    if (ann.points.length > 0) {
                        ctx.moveTo(ann.points[0].x * w, ann.points[0].y * h);
                        for (let i = 1; i < ann.points.length; i++) {
                            ctx.lineTo(ann.points[i].x * w, ann.points[i].y * h);
                        }
                    }
                    ctx.stroke();
                }
            });
        }
        
        // Initial draw
        redrawAnnotations();

        function getTouchPos(e) {
            const rect = canvas.getBoundingClientRect();
            const touch = e.touches[0];
            return {
                x: (touch.clientX - rect.left) / rect.width, // Normalize 0-1
                y: (touch.clientY - rect.top) / rect.height
            };
        }
        
        canvas.addEventListener('touchstart', function(e) {
            if (!isDrawingMode) return;
            e.preventDefault();
            isDrawing = true;
            const pos = getTouchPos(e);
            points = [pos];
            
            ctx.beginPath();
            ctx.strokeStyle = drawingColor;
            ctx.lineWidth = drawingLineWidth * (canvas.width / 1000);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.moveTo(pos.x * canvas.width, pos.y * canvas.height);
        }, { passive: false });
        
        canvas.addEventListener('touchmove', function(e) {
            if (!isDrawing || !isDrawingMode) return;
            e.preventDefault();
            const pos = getTouchPos(e);
            points.push(pos);
            
            ctx.lineTo(pos.x * canvas.width, pos.y * canvas.height);
            ctx.stroke();
        }, { passive: false });
        
        const endDrawing = function(e) {
             if (!isDrawing) return;
             isDrawing = false;
             
             // Save path
             if (points.length > 0) {
                 const newPath = {
                     type: 'path',
                     color: drawingColor,
                     width: drawingLineWidth,
                     points: points
                 };
                 const currentAnns = pageAnnotations.get(pageNum) || [];
                 currentAnns.push(newPath);
                 pageAnnotations.set(pageNum, currentAnns);
             }
        };
        
        canvas.addEventListener('touchend', endDrawing);
        canvas.addEventListener('touchcancel', endDrawing);
        
        // Attach redraw function to wrapper for external calls
        canvas.redraw = redrawAnnotations;
      }
      
      function renderPage(page, pageNum) {
        return new Promise((resolve, reject) => {
          try {
            const viewport = page.getViewport({ scale: 1 });
            
            if (baseScaleFactor === 1) {
              const containerWidth = window.innerWidth - 16;
              baseScaleFactor = containerWidth / viewport.width;
            }
            
            const displayScale = baseScaleFactor * currentZoom;
            const renderScale = displayScale * resolutionQuality;
            
            const displayViewport = page.getViewport({ scale: displayScale });
            const renderViewport = page.getViewport({ scale: renderScale });
            
            const wrapper = document.createElement('div');
            wrapper.className = 'page-wrapper' + (isDrawingMode ? ' drawing-enabled' : '');
            wrapper.style.width = displayViewport.width + 'px';
            wrapper.style.height = displayViewport.height + 'px';
            wrapper.setAttribute('data-page', pageNum);
            
            const pageLabel = document.createElement('div');
            pageLabel.className = 'page-number';
            pageLabel.textContent = pageNum + ' / ' + pdfDoc.numPages;
            wrapper.appendChild(pageLabel);
            
            // PDF Canvas
            const canvas = document.createElement('canvas');
            canvas.className = 'pdf-canvas';
            const ctx = canvas.getContext('2d', { 
              alpha: false,
              willReadFrequently: false 
            });
            
            canvas.height = renderViewport.height;
            canvas.width = renderViewport.width;
            canvas.style.width = displayViewport.width + 'px';
            canvas.style.height = displayViewport.height + 'px';
            
            wrapper.appendChild(canvas);

            // Drawing Canvas (Overlay)
            const drawCanvas = document.createElement('canvas');
            drawCanvas.className = 'drawing-layer';
            // Match resolution of render canvas for crisp drawings
            drawCanvas.height = renderViewport.height;
            drawCanvas.width = renderViewport.width;
            // Display size matches wrapper
            drawCanvas.style.width = displayViewport.width + 'px';
            drawCanvas.style.height = displayViewport.height + 'px';
            
            wrapper.appendChild(drawCanvas);
            
            // Initialize drawing logic for this page
            initDrawingCanvas(drawCanvas, pageNum);

            const renderContext = {
              canvasContext: ctx,
              viewport: renderViewport,
              enableWebGL: true,
              renderInteractiveForms: false
            };
            
            page.render(renderContext).promise
              .then(() => {
                resolve(wrapper);
              })
              .catch(reject);
          } catch (error) {
            reject(error);
          }
        });
      }
      
      function renderAllPages(zoom = currentZoom) {
        if (isRendering || !pdfDoc) return Promise.reject("Already rendering or no PDF");
        
        isRendering = true;
        clearContainer();
        currentZoom = zoom;
        
        const renderPromises = [];
        
        for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
          renderPromises.push(
            pdfDoc.getPage(pageNum)
              .then(page => renderPage(page, pageNum))
              .then(wrapper => {
                renderedPages.set(pageNum, wrapper);
                return wrapper;
              })
          );
        }
        
        return Promise.all(renderPromises)
          .then(wrappers => {
            wrappers.forEach(wrapper => {
              container.appendChild(wrapper);
            });
            
            loadingEl.style.display = 'none';
            isRendering = false;
            postMessage({ 
              type: 'PDF_LOADED', 
              zoom: currentZoom,
              totalPages: pdfDoc.numPages
            });
            
            updateCurrentPage();
          })
          .catch(error => {
            console.error('Rendering error:', error);
            loadingEl.innerHTML = '<div>حدث خطأ في عرض الملف</div><div class="loading-progress">' + error.message + '</div>';
            isRendering = false;
            postMessage({ 
              type: 'PDF_ERROR',
              error: error.message || 'خطأ في عرض الملف'
            });
          });
      }
      
      // Expose functions for React Native to call
      window.refreshState = function() {
        if (pdfDoc) {
          const page = getCurrentPageCalculated();
          postMessage({ 
            type: 'STATE_REFRESH',
            page: page,
            zoom: currentZoom,
            totalPages: pdfDoc.numPages
          });
        }
      };

      window.zoomPDF = function(zoom) {
        if (pdfDoc && !isRendering) {
            // Calculate current relative scroll position
            const currentScroll = viewport.scrollTop;
            const totalHeight = viewport.scrollHeight;
            const relativePos = totalHeight > 0 ? currentScroll / totalHeight : 0;

            const clampedZoom = Math.max(0.5, Math.min(4, zoom));
            
            renderAllPages(clampedZoom).then(() => {
                // Restore relative scroll position
                // We use timeout to ensure layout is done
                setTimeout(() => {
                    viewport.scrollTop = relativePos * viewport.scrollHeight;
                }, 0);
            });
            
            postMessage({ type: 'ZOOM_CHANGED', zoom: clampedZoom });
        }
      };
      
      window.setResolution = function(quality) {
        if (pdfDoc && !isRendering) {
          resolutionQuality = quality;
          renderAllPages(currentZoom);
        }
      };

      window.setDrawingMode = function(enabled) {
        isDrawingMode = enabled;
        const wrappers = document.querySelectorAll('.page-wrapper');
        wrappers.forEach(w => {
            if (enabled) {
                w.classList.add('drawing-enabled');
            } else {
                w.classList.remove('drawing-enabled');
            }
        });
      };

      window.setDrawingColor = function(color) {
        drawingColor = color;
      };

      window.clearPageDrawings = function() {
        const page = getCurrentPageCalculated();
        if (page > 0) {
            pageAnnotations.set(page, []);
            // Redraw current page canvas
            const wrapper = renderedPages.get(page);
            if (wrapper) {
                const canvas = wrapper.querySelector('.drawing-layer');
                if (canvas && canvas.redraw) {
                    canvas.redraw();
                }
            }
        }
      };
      
      window.undoLastDrawing = function() {
        const page = getCurrentPageCalculated();
        if (page > 0) {
            const anns = pageAnnotations.get(page) || [];
            if (anns.length > 0) {
                anns.pop();
                pageAnnotations.set(page, anns);
                // Redraw
                const wrapper = renderedPages.get(page);
                if (wrapper) {
                    const canvas = wrapper.querySelector('.drawing-layer');
                    if (canvas && canvas.redraw) {
                        canvas.redraw();
                    }
                }
            }
        }
      };
      
      window.goToPage = function(pageNumber) {
        if (pdfDoc && pageNumber >= 1 && pageNumber <= pdfDoc.numPages) {
          const pageWrapper = renderedPages.get(pageNumber);
          if (pageWrapper) {
            pageWrapper.scrollIntoView({ behavior: 'auto', block: 'start' });
            setTimeout(() => {
              postMessage({ type: 'PAGE_CHANGED', page: pageNumber });
            }, 100);
          }
        }
      };
      
      // Load PDF
      function loadPDF() {
        const loadingTask = pdfjsLib.getDocument({
          url: pdfUrl,
          withCredentials: false,
          httpHeaders: {
            'Accept': 'application/pdf'
          },
          cMapUrl: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/cmaps/',
          cMapPacked: true,
          isEvalSupported: false,
          verbosity: 0
        });
        
        loadingTask.onProgress = function(progress) {
          if (progress.total > 0) {
            const percent = (progress.loaded / progress.total) * 100;
            updateProgress(percent);
          }
        };
        
        loadingTask.promise
          .then(pdf => {
            pdfDoc = pdf;
            renderAllPages(1);
          })
          .catch(error => {
            console.error('PDF loading error:', error);
            
            // Fallback: blob fetch
            fetch(pdfUrl, {
              method: 'GET',
              mode: 'cors',
              credentials: 'omit',
              cache: 'default'
            })
            .then(response => {
              if (!response.ok) {
                throw new Error('HTTP ' + response.status + ': ' + response.statusText);
              }
              
              const reader = response.body.getReader();
              const contentLength = parseInt(response.headers.get('content-length') || '0');
              let receivedLength = 0;
              let chunks = [];
              
              function readChunk() {
                return reader.read().then(({done, value}) => {
                  if (done) {
                    return new Blob(chunks);
                  }
                  
                  chunks.push(value);
                  receivedLength += value.length;
                  
                  if (contentLength > 0) {
                    updateProgress((receivedLength / contentLength) * 100);
                  }
                  
                  return readChunk();
                });
              }
              
              return readChunk();
            })
            .then(blob => {
              return blob.arrayBuffer();
            })
            .then(arrayBuffer => {
              return pdfjsLib.getDocument({
                data: arrayBuffer,
                cMapUrl: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/cmaps/',
                cMapPacked: true,
                isEvalSupported: false
              }).promise;
            })
            .then(pdf => {
              pdfDoc = pdf;
              renderAllPages(1);
            })
            .catch(fetchError => {
              console.error('Complete loading failure:', fetchError);
              loadingEl.innerHTML = '<div>حدث خطأ في تحميل الملف</div><div class="loading-progress">' + (fetchError.message || 'خطأ غير معروف') + '</div>';
              postMessage({ 
                type: 'PDF_ERROR', 
                error: fetchError.message || 'خطأ في تحميل الملف'
              });
            });
          });
      }
      
      loadPDF();
    })();
  </script>
</body>
</html>
    `,
    [pdfUrl, colors.background.primary, colors.text.primary, resolution]
  );

  const handleMessage = useCallback((event: any) => {
    try {
      const data: PDFMessage = JSON.parse(event.nativeEvent.data);

      switch (data.type) {
        case 'PDF_LOADED':
          setLoading(false);
          setError(null);
          if (data.zoom) setCurrentZoom(data.zoom);
          if (data.totalPages) {
            setTotalPages(data.totalPages);
            onLoad?.(data.totalPages);
          }
          break;

        case 'PDF_ERROR':
          setError(data.error || 'حدث خطأ في تحميل الملف');
          setLoading(false);
          onError?.(data.error || 'حدث خطأ في تحميل الملف');
          break;

        case 'ZOOM_CHANGED':
          if (data.zoom) {
            setCurrentZoom(data.zoom);
            onZoomChange?.(data.zoom);
          }
          break;

        case 'PAGE_CHANGED':
          if (data.page) {
            setCurrentPage(data.page);
            onPageChange?.(data.page, totalPages || data.totalPages || 0);
          }
          break;

        case 'LOAD_PROGRESS':
          if (data.progress) setLoadProgress(data.progress);
          break;

        case 'STATE_REFRESH':
          if (data.page) {
            setCurrentPage(data.page);
            onPageChange?.(data.page, data.totalPages || totalPages);
          }
          if (data.zoom) {
            setCurrentZoom(data.zoom);
            onZoomChange?.(data.zoom);
          }
          if (data.totalPages) {
            setTotalPages(data.totalPages);
          }
          break;
      }
    } catch (err) {
      console.error('Message parsing error:', err);
    }
  }, [onPageChange, onZoomChange, onLoad, onError, totalPages]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background.primary }, style]} className={className}>

      {error ? (
        <View style={styles.errorContainer}>
          <CText className="text-text-primary text-center mb-md text-lg">
            حدث خطأ في تحميل الملف
          </CText>
          <CText className="text-text-secondary text-center text-sm">
            {error}
          </CText>
          <CText className="text-text-secondary text-center mt-sm text-xs">
            يرجى التحقق من الاتصال بالإنترنت والمحاولة مرة أخرى
          </CText>
        </View>
      ) : (
        <WebView
          ref={webViewRef}
          source={{ html: htmlContent }}
          style={styles.webview}
          onLoadStart={() => setLoading(true)}
          onMessage={handleMessage}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={false}
          scalesPageToFit={false}
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          bounces={true}
          scrollEnabled={true}
          nestedScrollEnabled={true}
          overScrollMode="content"
          allowsInlineMediaPlayback={true}
          mediaPlaybackRequiresUserAction={false}
          allowsBackForwardNavigationGestures={false}
          setSupportMultipleWindows={false}
          sharedCookiesEnabled={false}
          cacheEnabled={true}
          cacheMode="LOAD_CACHE_ELSE_NETWORK"
          originWhitelist={["*"]}
          mixedContentMode="always"
          allowsFullscreenVideo={false}
        />
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  webview: {
    flex: 1,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
});

PDFReaderComponent.displayName = 'PDFReader';

export default PDFReaderComponent;
export type { PDFReaderProps, PDFReaderRef };
