import { useState, useEffect, useRef } from "react";
import Editor from "react-simple-code-editor";
import Prism from "prismjs";
import "prismjs/components/prism-clike";
import "prismjs/components/prism-javascript";
import "prismjs/components/prism-python";
import "prismjs/themes/prism-dark.css";
import { Folder, FileCode, Plus, Trash2, Save, Share, Terminal, Play, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { Project } from "@shared/schema";
import { io, Socket } from "socket.io-client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format } from "date-fns";

interface CodeEditorProps {
  project?: Project | null;
  onSave?: (code: string) => void;
  socket?: Socket | null;
  activeUsers?: { id: string; username: string }[];
}

interface File {
  name: string;
  content: string;
  language: string;
}

interface ExecutionRecord {
  id: string;
  timestamp: Date;
  output: string[];
  status: 'success' | 'error';
}

export function CodeEditor({ project, onSave, socket }: CodeEditorProps) {
  const [files, setFiles] = useState<File[]>([
    { name: "main.js", content: "// Start coding...", language: "javascript" }
  ]);
  const [activeFileName, setActiveFileName] = useState<string>("main.js");
  const [newFileName, setNewFileName] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [output, setOutput] = useState<string[]>([]);
  const [history, setHistory] = useState<ExecutionRecord[]>([]);

  useEffect(() => {
    if (project?.code) {
      try {
        // Try to parse as JSON (new format)
        const parsed = JSON.parse(project.code);
        if (Array.isArray(parsed)) {
          setFiles(parsed);
          if (parsed.length > 0) {
            setActiveFileName(parsed[0].name);
          }
          return;
        }
      } catch (e) {
        // Fallback to legacy format (single string)
        const isPython = project.language === "python";
        const fileName = isPython ? "main.py" : "main.js";
        setFiles([{ 
          name: fileName, 
          content: project.code, 
          language: project.language || "javascript" 
        }]);
        setActiveFileName(fileName);
      }
    }
  }, [project]);

  // Ensure activeFileName is valid when files change
  useEffect(() => {
    if (files.length > 0 && !files.some(f => f.name === activeFileName)) {
      setActiveFileName(files[0].name);
    }
  }, [files, activeFileName]);

  useEffect(() => {
    if (!socket) return;

    const handleCodeUpdate = (newCode: string) => {
      try {
        const parsed = JSON.parse(newCode);
        if (Array.isArray(parsed)) {
          setFiles(parsed);
        }
      } catch (e) {
        console.error("Failed to parse incoming code update", e);
      }
    };

    socket.on("code_update", handleCodeUpdate);

    return () => {
      socket.off("code_update", handleCodeUpdate);
    };
  }, [socket]);

  const activeFile = files.find(f => f.name === activeFileName) || files[0];

  const handleCodeChange = (newCode: string) => {
    // Use activeFile.name instead of activeFileName to ensure we update the correct file
    // even if activeFileName state hasn't propagated yet (though it should have)
    const targetFileName = activeFile?.name || activeFileName;
    
    const updatedFiles = files.map(f => 
      f.name === targetFileName ? { ...f, content: newCode } : f
    );
    setFiles(updatedFiles);
    
    if (project?.id && socket) {
      socket.emit("code_change", {
        projectId: project.id,
        code: JSON.stringify(updatedFiles)
      });
    }
  };

  const handleSave = () => {
    onSave?.(JSON.stringify(files));
  };

  const runCode = async () => {
    setOutput([]);
    const userCode = activeFile?.content || "";
    const language = activeFile?.language || "javascript";
    const isPython = language === "python" || activeFile?.name.endsWith(".py");
    const isJs = language === "javascript" || activeFile?.name.endsWith(".js");
    const isTs = language === "typescript" || activeFile?.name.endsWith(".ts");

    if (isPython || isJs || isTs) {
      try {
        setOutput([`Running ${language} code on server...`]);
        const response = await fetch("/api/run-code", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            code: userCode, 
            language: isPython ? "python" : (isTs ? "typescript" : "javascript") 
          })
        });
        
        const data = await response.json();
        let newOutput: string[] = [];
        let status: 'success' | 'error' = 'success';

        if (data.output) {
          let lines = data.output.split("\n");
          if (lines.length > 0 && lines[lines.length - 1] === "") {
            lines.pop();
          }
          newOutput = lines;
          setOutput(lines);
        } else if (data.error) {
          newOutput = [`Error: ${data.error}`];
          setOutput(newOutput);
          status = 'error';
        }

        setHistory(prev => [{
          id: Date.now().toString(),
          timestamp: new Date(),
          output: newOutput,
          status
        }, ...prev]);

      } catch (err: any) {
        const errorOutput = [`Request Error: ${err.message}`];
        setOutput(errorOutput);
        setHistory(prev => [{
          id: Date.now().toString(),
          timestamp: new Date(),
          output: errorOutput,
          status: 'error'
        }, ...prev]);
      }
      return;
    }
    
    // Fallback for other languages (client-side execution if possible, or just message)
    setOutput(["Language not supported for execution."]);
  };

  const handleAddFile = () => {
    if (!newFileName) return;
    
    let fileName = newFileName;
    if (!fileName.includes('.')) {
        fileName = `${fileName}.js`;
    }
    
    if (files.some(f => f.name === fileName)) {
      alert("File already exists");
      return;
    }

    const language = fileName.endsWith('.py') ? 'python' : 'javascript';
    const content = language === 'python' ? '# Start coding...' : '// Start coding...';

    const newFile = {
      name: fileName,
      content: content,
      language: language
    };

    const updatedFiles = [...files, newFile];
    setFiles(updatedFiles);
    setActiveFileName(fileName);
    setNewFileName("");
    setIsDialogOpen(false);
  };

  const handleDeleteFile = (fileName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (files.length <= 1) {
      alert("Cannot delete the last file");
      return;
    }

    const updatedFiles = files.filter(f => f.name !== fileName);
    setFiles(updatedFiles);
    
    if (activeFileName === fileName) {
      setActiveFileName(updatedFiles[0].name);
    }
  };

  return (
    <ResizablePanelGroup direction="horizontal" className="min-h-[600px] border rounded-lg bg-[#1e1e1e] text-white overflow-hidden">
      <ResizablePanel defaultSize={20} minSize={15}>
        <div className="h-full flex flex-col border-r border-gray-700">
          <div className="p-4 border-b border-gray-700 flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold">
              <Folder className="h-4 w-4 text-blue-400" />
              <span>Files</span>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-6 w-6 hover:bg-gray-700">
                  <Plus className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New File</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="filename">File Name</Label>
                    <Input
                      id="filename"
                      value={newFileName}
                      onChange={(e) => setNewFileName(e.target.value)}
                      placeholder="script.js"
                    />
                  </div>
                  <Button onClick={handleAddFile}>Create File</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          <ScrollArea className="flex-1">
            <div className="p-2 space-y-1">
              {files.map((file) => (
                <div
                  key={file.name}
                  onClick={() => setActiveFileName(file.name)}
                  className={`flex items-center justify-between w-full p-2 rounded-md text-sm cursor-pointer group ${
                    activeFileName === file.name
                      ? "bg-blue-600/20 text-blue-400"
                      : "hover:bg-gray-800 text-gray-400"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <FileCode className="h-4 w-4" />
                    <span>{file.name}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 opacity-0 group-hover:opacity-100 hover:bg-red-500/20 hover:text-red-400"
                    onClick={(e) => handleDeleteFile(file.name, e)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>
      </ResizablePanel>
      
      <ResizableHandle className="bg-gray-700" />
      
      <ResizablePanel defaultSize={80}>
        <ResizablePanelGroup direction="vertical">
          <ResizablePanel defaultSize={70}>
            <div className="h-full flex flex-col">
              <div className="flex items-center justify-between p-2 border-b border-gray-700 bg-[#1e1e1e]">
                <div className="flex items-center gap-2 px-4 text-sm text-gray-400">
                  <FileCode className="h-4 w-4" />
                  <span>{activeFileName}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Button 
                    size="sm" 
                    onClick={runCode}
                    className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white"
                  >
                    <Play className="h-4 w-4" />
                    Run
                  </Button>
                  <Button 
                    size="sm" 
                    onClick={handleSave}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Save className="h-4 w-4" />
                    Save
                  </Button>
                </div>
              </div>
              <div className="flex-1 overflow-auto font-mono text-sm">
                <Editor
                  value={activeFile?.content || ""}
                  onValueChange={handleCodeChange}
                  highlight={(code) => Prism.highlight(
                    code,
                    activeFile?.language === "python" ? Prism.languages.python : Prism.languages.javascript,
                    activeFile?.language === "python" ? "python" : "javascript"
                  )}
                  padding={20}
                  style={{
                    fontFamily: '"Fira Code", "Fira Mono", monospace',
                    fontSize: 14,
                    backgroundColor: "#1e1e1e",
                    minHeight: "100%",
                  }}
                  className="min-h-full"
                />
              </div>
            </div>
          </ResizablePanel>
          
          <ResizableHandle className="bg-gray-700" />
          
          <ResizablePanel defaultSize={30}>
            <div className="h-full flex flex-col bg-[#1e1e1e] border-t border-gray-700">
              <Tabs defaultValue="terminal" className="flex-1 flex flex-col">
                <div className="flex items-center justify-between border-b border-gray-700 px-2">
                  <TabsList className="bg-transparent h-9 p-0">
                    <TabsTrigger 
                      value="terminal" 
                      className="data-[state=active]:bg-gray-800 data-[state=active]:text-gray-200 text-gray-500 rounded-none h-9 px-4 border-b-2 border-transparent data-[state=active]:border-blue-500"
                    >
                      <Terminal className="h-4 w-4 mr-2" />
                      Terminal
                    </TabsTrigger>
                    <TabsTrigger 
                      value="history" 
                      className="data-[state=active]:bg-gray-800 data-[state=active]:text-gray-200 text-gray-500 rounded-none h-9 px-4 border-b-2 border-transparent data-[state=active]:border-blue-500"
                    >
                      <Clock className="h-4 w-4 mr-2" />
                      History
                    </TabsTrigger>
                  </TabsList>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-6 text-xs hover:bg-gray-700 text-gray-400"
                    onClick={() => setOutput([])}
                  >
                    Clear
                  </Button>
                </div>

                <TabsContent value="terminal" className="flex-1 p-0 m-0 overflow-hidden">
                  <ScrollArea className="h-full p-4 font-mono text-sm">
                    {output.length === 0 ? (
                      <div className="text-gray-500 italic">Run your code to see output here...</div>
                    ) : (
                      <div className="space-y-1">
                        {output.map((line, i) => (
                          <div key={i} className="text-gray-300 whitespace-pre-wrap border-b border-gray-800/50 pb-1 last:border-0">
                            <span className="text-green-500 mr-2">$</span>
                            {line}
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="history" className="flex-1 p-0 m-0 overflow-hidden">
                  <ScrollArea className="h-full">
                    <div className="divide-y divide-gray-800">
                      {history.length === 0 ? (
                        <div className="p-4 text-gray-500 italic">No execution history yet.</div>
                      ) : (
                        history.map((record) => (
                          <div key={record.id} className="p-3 hover:bg-gray-800/50 transition-colors">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs text-gray-500">
                                {format(record.timestamp, "HH:mm:ss")}
                              </span>
                              <span className={`text-xs px-2 py-0.5 rounded ${
                                record.status === 'success' ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'
                              }`}>
                                {record.status === 'success' ? 'Success' : 'Error'}
                              </span>
                            </div>
                            <div className="font-mono text-xs text-gray-300 space-y-1 pl-2 border-l-2 border-gray-700">
                              {record.output.slice(0, 3).map((line, i) => (
                                <div key={i} className="truncate">{line}</div>
                              ))}
                              {record.output.length > 3 && (
                                <div className="text-gray-500 italic">... {record.output.length - 3} more lines</div>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
