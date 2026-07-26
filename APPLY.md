# Apply this frontend implementation

This archive is an overlay for the repository created from the Defra CDP Node.js frontend template.

From the extracted overlay directory, copy its contents over your clone:

```bash
rsync -av --exclude APPLY.md ./ /path/to/defra-model-broker-frontend/
```

Or copy the listed files manually. Review the changes with Git before committing:

```bash
cd /path/to/defra-model-broker-frontend
git status
git diff
```

The overlay does not include `node_modules`, generated assets or secrets.
