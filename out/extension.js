"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.CustomTreeItem = void 0;
exports.activate = activate;
const vscode = __importStar(require("vscode"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
;
// Represents a single item in the tree view.
class CustomTreeItem extends vscode.TreeItem {
    docSection;
    collapsibleState;
    filePath;
    constructor(docSection, collapsibleState, filePath) {
        let x = 1;
        let treeLabel = "Un-Titled Section";
        if (docSection && docSection.DisplayTitle) {
            treeLabel = docSection.SectionTitle;
        }
        super(treeLabel, collapsibleState);
        this.docSection = docSection;
        this.collapsibleState = collapsibleState;
        this.filePath = filePath;
        if (docSection && docSection.HasContent) {
            this.command = {
                command: 'myExtension.openFile', // A new command for opening files
                title: 'Open File',
                arguments: [docSection.ContentFileUrl] // Pass the file path as an argument
            };
        }
    }
}
exports.CustomTreeItem = CustomTreeItem;
// Provides the data for the tree view.
class CustomDataProvider {
    // This is a private event emitter to notify VS Code of data changes.
    _onDidChangeTreeData = new vscode.EventEmitter();
    onDidChangeTreeData = this._onDidChangeTreeData.event;
    _treeJsonData;
    // Returns the tree item for a given element.
    getTreeItem(element) {
        return element;
    }
    // Returns the children for a given element or the root if no element is provided.
    getChildren(element) {
        if (this._treeJsonData) {
            if (element) {
                if (element.docSection?.Sections) {
                    let arr = [];
                    for (let i = 0; i < element.docSection.Sections.length; i++) {
                        arr.push(new CustomTreeItem(element.docSection.Sections[i], vscode.TreeItemCollapsibleState.Expanded));
                    }
                    return Promise.resolve(arr);
                }
                else {
                    return Promise.resolve([]);
                }
            }
            else {
                return Promise.resolve([
                    new CustomTreeItem(this._treeJsonData, vscode.TreeItemCollapsibleState.Expanded)
                ]);
            }
        }
        else {
            return Promise.resolve([
                new CustomTreeItem(undefined, vscode.TreeItemCollapsibleState.None)
            ]);
        }
    }
    // Optional: Call this method to refresh the tree view.
    refresh(obj) {
        this._treeJsonData = obj;
        this._onDidChangeTreeData.fire();
    }
}
function activate(context) {
    // Create an instance of your data provider.
    const treeDataProvider = new CustomDataProvider();
    // Register the tree view. The ID must match the one in package.json.
    vscode.window.registerTreeDataProvider('myTreeView', treeDataProvider);
    const disposableOpenFile = vscode.commands.registerCommand('myExtension.openFile', (filePath) => {
        if (!filePath) {
            vscode.window.showWarningMessage('No file path was provided.');
            return;
        }
        if (vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders[0]) {
            let u = vscode.workspace.workspaceFolders[0].uri.path;
            let fsu = vscode.workspace.workspaceFolders[0].uri.fsPath;
            let fullPath = path.join(fsu, filePath);
            const fileUri = vscode.Uri.file(fullPath);
            // Open the document in the editor.
            vscode.workspace.openTextDocument(fileUri).then(doc => {
                vscode.window.showTextDocument(doc);
            }, error => {
                vscode.window.showErrorMessage(`Could not open file: ${error.message}`);
            });
        }
        else {
            vscode.window.showErrorMessage(`Must open folder before using this tool.`);
        }
    });
    // Register the command to open a file using a file picker dialog.
    const loadFileCommand = vscode.commands.registerCommand('myExtension.loadCustomFile', async () => {
        const options = {
            canSelectMany: false,
            openLabel: 'Select a file',
            filters: {
                'All Files': ['*']
            }
        };
        const fileUri = await vscode.window.showOpenDialog(options);
        if (fileUri && fileUri.length > 0) {
            const selectedFile = fileUri[0];
            try {
                fs.readFile(selectedFile.fsPath, { encoding: "utf-8" }, (err, dat) => {
                    const importedObject = JSON.parse(dat);
                    treeDataProvider.refresh(importedObject);
                    let x = 1;
                });
            }
            catch (error) {
                vscode.window.showErrorMessage(`Failed to open file: ${error instanceof Error ? error.message : String(error)}`);
            }
        }
    });
    context.subscriptions.push(loadFileCommand);
}
//# sourceMappingURL=extension.js.map