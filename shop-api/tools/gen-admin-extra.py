#!/usr/bin/env python3
"""Zet src/admin-extra.src.js om naar src/admin-extra.js (string die in de beheerpagina komt)."""
import pathlib
root = pathlib.Path(__file__).resolve().parent.parent / 'src'
src = (root / 'admin-extra.src.js').read_text()
esc = src.replace('\\', '\\\\').replace('`', '\\`').replace('${', '\\${')
(root / 'admin-extra.js').write_text('// AUTOMATISCH GEMAAKT uit admin-extra.src.js — niet rechtstreeks aanpassen.\nexport const ADMIN_EXTRA = `' + esc + '`;\n')
print('admin-extra.js bijgewerkt')
