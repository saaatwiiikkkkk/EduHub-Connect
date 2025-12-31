import { useEffect, useRef, useState } from "react";
import { Socket } from "socket.io-client";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Eraser, Pen, Trash2, Download } from "lucide-react";

interface WhiteboardProps {
  socket: Socket | null;
  projectId: string;
}

interface DrawData {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  color: string;
  width: number;
}

export function Whiteboard({ socket, projectId }: WhiteboardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState("#000000");
  const [lineWidth, setLineWidth] = useState(2);
  const [tool, setTool] = useState<"pen" | "eraser">("pen");
  const lastPos = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas size to parent size
    const resize = () => {
      const parent = canvas.parentElement;
      if (parent) {
        canvas.width = parent.clientWidth;
        canvas.height = parent.clientHeight;
      }
    };
    // Initial resize
    resize();
    
    // Add resize listener
    window.addEventListener("resize", resize);

    // Socket listeners
    if (socket) {
      const handleDraw = (data: DrawData) => {
        drawLine(ctx, data.x0, data.y0, data.x1, data.y1, data.color, data.width);
      };

      const handleClear = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      };

      const handleBoardState = (history: DrawData[]) => {
         history.forEach(data => {
            drawLine(ctx, data.x0, data.y0, data.x1, data.y1, data.color, data.width);
         });
      };

      socket.on("draw", handleDraw);
      socket.on("clear_board", handleClear);
      socket.on("board_state", handleBoardState);
      
      // Request current board state when joining
      socket.emit("request_board_state", { projectId });

      return () => {
        window.removeEventListener("resize", resize);
        socket.off("draw", handleDraw);
        socket.off("clear_board", handleClear);
        socket.off("board_state", handleBoardState);
      };
    }

    return () => {
      window.removeEventListener("resize", resize);
    };
  }, [socket, projectId]);

  const drawLine = (
    ctx: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    color: string,
    width: number
  ) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.closePath();
  };

  const getPos = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    
    let clientX, clientY;
    if ('touches' in e) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
    } else {
        clientX = (e as React.MouseEvent).clientX;
        clientY = (e as React.MouseEvent).clientY;
    }
    
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true);
    lastPos.current = getPos(e);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !lastPos.current) return;
    const currentPos = getPos(e);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

    if (ctx && canvas) {
      const drawColor = tool === "eraser" ? "#ffffff" : color;
      const drawWidth = tool === "eraser" ? 20 : lineWidth;

      drawLine(
        ctx,
        lastPos.current.x,
        lastPos.current.y,
        currentPos.x,
        currentPos.y,
        drawColor,
        drawWidth
      );

      if (socket) {
        socket.emit("draw", {
          projectId,
          x0: lastPos.current.x,
          y0: lastPos.current.y,
          x1: currentPos.x,
          y1: currentPos.y,
          color: drawColor,
          width: drawWidth,
        });
      }
    }
    lastPos.current = currentPos;
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    lastPos.current = null;
  };

  const clearBoard = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (socket) {
        socket.emit("clear_board", { projectId });
      }
    }
  };
  
  const downloadBoard = () => {
      const canvas = canvasRef.current;
      if (canvas) {
          const url = canvas.toDataURL("image/png");
          const link = document.createElement('a');
          link.download = `whiteboard-${projectId}.png`;
          link.href = url;
          link.click();
      }
  }

  return (
    <div className="flex flex-col h-full w-full bg-white rounded-md overflow-hidden border">
      <div className="flex items-center gap-2 p-2 border-b bg-gray-50">
        <div className="flex items-center gap-1 border-r pr-2">
            <Button
            variant={tool === "pen" ? "secondary" : "ghost"}
            size="icon"
            onClick={() => setTool("pen")}
            title="Pen"
            >
            <Pen className="h-4 w-4" />
            </Button>
            <Button
            variant={tool === "eraser" ? "secondary" : "ghost"}
            size="icon"
            onClick={() => setTool("eraser")}
            title="Eraser"
            >
            <Eraser className="h-4 w-4" />
            </Button>
        </div>
        
        <div className="flex items-center gap-2 border-r pr-2">
            <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="w-8 h-8 cursor-pointer border-none bg-transparent"
            title="Color"
            />
            <div className="w-24">
                <Slider
                    value={[lineWidth]}
                    min={1}
                    max={20}
                    step={1}
                    onValueChange={(vals) => setLineWidth(vals[0])}
                    title="Line Width"
                />
            </div>
        </div>

        <div className="flex items-center gap-1 ml-auto">
             <Button variant="ghost" size="icon" onClick={downloadBoard} title="Download">
                <Download className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={clearBoard} title="Clear Board">
                <Trash2 className="h-4 w-4 text-red-500" />
            </Button>
        </div>
      </div>
      <div className="flex-1 relative touch-none bg-white">
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="absolute top-0 left-0 w-full h-full cursor-crosshair"
        />
      </div>
    </div>
  );
}
