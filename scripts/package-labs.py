"""Package the self-contained fixture lab tree, preserving training dotfiles."""
from pathlib import Path
import zipfile

root = Path('labs')
excluded = {'node_modules', '.git', '.local', 'dist', '.DS_Store'}


def include(path):
    parts = path.relative_to(root).parts
    if path.is_symlink() or any(part in excluded for part in parts):
        return False
    return not any(part.startswith('.env') and part != '.env.example' for part in parts)


with zipfile.ZipFile('dist/downloads/ccar-f-typescript-labs.zip', 'w', zipfile.ZIP_DEFLATED) as archive:
    for path in sorted(root.rglob('*')):
        if path.is_file() and include(path):
            archive.write(path, Path('ccar-f-typescript-labs') / path.relative_to(root))
