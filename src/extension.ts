import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';


interface DocSection {
	IsNumbered: boolean;
	SectionNumber: string;
	DisplayTitle: boolean;
	SectionTitle: string
	HasContent: boolean;
	ContentFileUrl: string;
	CustomStyle: string;
	CustomClass: string;
	ElementId: string;
	Sections: DocSection[];
};

// Represents a single item in the tree view.
export class CustomTreeItem extends vscode.TreeItem {
	constructor(
		public readonly docSection?: DocSection,
		public readonly collapsibleState?: vscode.TreeItemCollapsibleState,
		public readonly filePath?: string
	) {
		let x = 1;
		let treeLabel = "Un-Titled Section";
		if (docSection && docSection.DisplayTitle) {
			treeLabel = docSection.SectionTitle;
		}



		super(treeLabel, collapsibleState);



		if (docSection && docSection.HasContent) {
			this.command = {
				command: 'myExtension.openFile', // A new command for opening files
				title: 'Open File',
				arguments: [docSection.ContentFileUrl] // Pass the file path as an argument
			};
		}

	}
}

// Provides the data for the tree view.
class CustomDataProvider implements vscode.TreeDataProvider<CustomTreeItem> {
	// This is a private event emitter to notify VS Code of data changes.
	private _onDidChangeTreeData: vscode.EventEmitter<CustomTreeItem | undefined | null | void> = new vscode.EventEmitter<CustomTreeItem | undefined | null | void>();
	readonly onDidChangeTreeData: vscode.Event<CustomTreeItem | undefined | null | void> = this._onDidChangeTreeData.event;

	private _treeJsonData!: DocSection;

	// Returns the tree item for a given element.
	getTreeItem(element: CustomTreeItem): vscode.TreeItem {
		return element;
	}

	// Returns the children for a given element or the root if no element is provided.
	getChildren(element?: CustomTreeItem): Thenable<CustomTreeItem[]> {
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
	refresh(obj: DocSection): void {
		this._treeJsonData = obj;
		this._onDidChangeTreeData.fire();
	}
}

export function activate(context: vscode.ExtensionContext) {
	// Create an instance of your data provider.
	const treeDataProvider = new CustomDataProvider();

	// Register the tree view. The ID must match the one in package.json.
	vscode.window.registerTreeDataProvider('myTreeView', treeDataProvider);



	const disposableOpenFile = vscode.commands.registerCommand('myExtension.openFile', (filePath: string) => {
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
		const options: vscode.OpenDialogOptions = {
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


					const importedObject: DocSection = JSON.parse(dat);
					treeDataProvider.refresh(importedObject);

					let x = 1;
				});
			} catch (error) {
				vscode.window.showErrorMessage(`Failed to open file: ${error instanceof Error ? error.message : String(error)}`);
			}
		}
	});

	context.subscriptions.push(loadFileCommand);
}
