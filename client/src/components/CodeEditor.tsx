import { useState } from "react";
import Editor from "react-simple-code-editor";
import Prism from "prismjs";
import "prismjs/components/prism-clike";
import "prismjs/components/prism-javascript";
import "prismjs/themes/prism-dark.css";
import { Folder, FileCode, Play, Save, Share, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";

export function CodeEditor() {
  const [code, setCode] = useState(`// Welcome to EduHub Code Playground
// Start coding your assignment below

function solvePuzzle(input) {
  console.log("Processing...");
  return input.split('').reverse().join('');
}

// Test Case
console.log(solvePuzzle("Hello World"));
`);

  const [output, setOutput] = useState("> Ready to execute...");

  const runCode = () => {
    setOutput("> Running...\n> Result: dlroW olleH\n> Execution time: 24ms");
  };

  return (
    <div className="h-[calc(100vh-8rem)] glass-panel rounded-xl overflow-hidden border border-white/10 flex flex-col">
      {/* Toolbar */}
      <div className="h-12 border-b border-white/5 bg-white/5 px-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5 mr-4">
            <div className="w-3 h-3 rounded-full bg-red-500/50"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500/50"></div>
            <div className="w-3 h-3 rounded-full bg-green-500/50"></div>
          </div>
          <span className="text-sm font-medium text-muted-foreground">main.js</span>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={runCode} className="text-green-400 hover:text-green-300 hover:bg-green-400/10">
            <Play size={16} className="mr-2" />
            Run
          </Button>
          <Button size="sm" variant="ghost">
            <Save size={16} className="mr-2" />
            Save
          </Button>
        </div>
      </div>

      <ResizablePanelGroup direction="horizontal">
        <ResizablePanel defaultSize={20} minSize={15} maxSize={30} className="bg-black/20 hidden md:block">
          <div className="p-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase mb-3 px-2">Explorer</h3>
            <div className="space-y-1">
              <Button variant="ghost" size="sm" className="w-full justify-start text-muted-foreground hover:text-primary hover:bg-primary/10">
                <Folder size={14} className="mr-2" />
                src
              </Button>
              <Button variant="ghost" size="sm" className="w-full justify-start pl-6 bg-primary/10 text-primary">
                <FileCode size={14} className="mr-2" />
                main.js
              </Button>
              <Button variant="ghost" size="sm" className="w-full justify-start pl-6 text-muted-foreground hover:text-foreground">
                <FileCode size={14} className="mr-2" />
                utils.js
              </Button>
              <Button variant="ghost" size="sm" className="w-full justify-start text-muted-foreground hover:text-foreground">
                <FileCode size={14} className="mr-2" />
                package.json
              </Button>
            </div>
          </div>
        </ResizablePanel>
        
        <ResizableHandle className="bg-white/5" />
        
        <ResizablePanel defaultSize={80}>
          <ResizablePanelGroup direction="vertical">
            <ResizablePanel defaultSize={70} className="bg-[#1e1e1e]/50 backdrop-blur-sm">
              <ScrollArea className="h-full">
                <Editor
                  value={code}
                  onValueChange={code => setCode(code)}
                  highlight={code => Prism.highlight(code, Prism.languages.javascript, 'javascript')}
                  padding={24}
                  style={{
                    fontFamily: '"JetBrains Mono", monospace',
                    fontSize: 14,
                    backgroundColor: "transparent",
                    minHeight: "100%"
                  }}
                  className="min-h-full"
                />
              </ScrollArea>
            </ResizablePanel>
            
            <ResizableHandle className="bg-white/5" />
            
            <ResizablePanel defaultSize={30} className="bg-black/40">
              <div className="h-full flex flex-col">
                <div className="h-8 border-b border-white/5 px-4 flex items-center gap-2">
                  <Terminal size={14} className="text-muted-foreground" />
                  <span className="text-xs font-medium text-muted-foreground">Terminal</span>
                </div>
                <div className="p-4 font-mono text-xs text-muted-foreground whitespace-pre-line">
                  {output}
                </div>
              </div>
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
