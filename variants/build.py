"""Builds a friend's copy of the studio from the main app.
Run from the repo root after any change to the main app:  python3 variants/build.py
Each copy gets its own name, colours, crest and icons, and its own storage names, so two copies
on one device never mix. Output goes to a folder of the same name (e.g. landon/)."""
import os, re, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VARIANTS = {
  'landon': dict(name='Landon', theme=dict(hw=220, sw=1.1, hg=26, sg=.85), bg='#0f131e', art='variants/landon-art'),
  # Travis's phone copy: just the Guild, playing as "Dad", writing files exactly like BRL (studio "brl")
  'travis': dict(name='Travis', theme=dict(hw=215, sw=.3, hg=210, sg=.12), bg='#121417', art='variants/travis-art', guild_only=True, studio='brl', player='Dad'),
}
TEXT = ['index.html','project.html','notebook.html','journal.html','settings.html','wing.html','trophy.html','guild.js','badges.js','studio.js','drive.js','config.js','sw.js','manifest.webmanifest','theme.css']
COPY = ['quill.png','shelf-flip.jpg','stone.jpg']
COPY_DIRS = ['badges']
for key, v in VARIANTS.items():
    out = os.path.join(ROOT, key); os.makedirs(out, exist_ok=True)
    n = v['name']; t = v['theme']; slug = n.lower() + 's-studio'; pre = n[0].lower()
    for f in TEXT:
        s = open(os.path.join(ROOT, f), encoding='utf-8').read()
        s = s.replace("Ella's", n + "'s").replace('Ella’s', n + '’s').replace("'Ella'", "'" + n + "'")
        s = s.replace('ellas-studio', slug)                      # IndexedDB name and backup-file tag
        s = s.replace('es2:', pre + 's2:').replace('es1:', pre + 's1:')   # localStorage / sessionStorage keys
        s = s.replace("'es-v", "'" + pre + "s-v").replace("'es-fonts'", "'" + pre + "s-fonts'").replace("startsWith('es-')", "startsWith('" + pre + "s-')")
        if f == 'theme.css':
            s = re.sub(r':root\{[^}]*\}', ':root{--hw:%s;--sw:%s;--hg:%s;--sg:%s}' % (t['hw'], t['sw'], t['hg'], t['sg']), s)
        if f == 'studio.js':
            s = s.replace("ES.themeOf=()=>({hw:356,sw:1,hg:39,sg:1,", "ES.themeOf=()=>({hw:%s,sw:%s,hg:%s,sg:%s," % (t['hw'], t['sw'], t['hg'], t['sg']))
        if v.get('studio') and f == 'guild.js':
            s = s.replace("G.STUDIO='%s'.toLowerCase()" % n, "G.STUDIO='%s'" % v['studio'])
        if v.get('guild_only') and f == 'badges.js':
            s = s.replace('B.on=true;', 'B.on=false;')
        if v.get('player') and f == 'studio.js':
            s = s.replace("ES.settings={name:'',birth:''", "ES.settings={name:'%s',birth:''" % v['player'])
        if v.get('guild_only') and f.endswith('.html'):
            for page in ('index.html', 'notebook.html', 'journal.html', 'settings.html', 'trophy.html'):
                s = re.sub(r'\s*<a href="%s"[^>]*>.*?</a>' % re.escape(page), '', s, flags=re.S)
        if v.get('guild_only') and f == 'manifest.webmanifest':
            s = s.replace('"short_name":"Studio"', '"short_name":"Guild"')
        if f == 'manifest.webmanifest' or f.endswith('.html'):
            s = s.replace('#191112', v['bg'])
        open(os.path.join(out, f), 'w', encoding='utf-8').write(s)
    if v.get('guild_only'):   # the Guild is the front page
        shutil.copy(os.path.join(out, 'wing.html'), os.path.join(out, 'index.html'))
    for f in COPY: shutil.copy(os.path.join(ROOT, f), os.path.join(out, f))
    for d in COPY_DIRS: shutil.copytree(os.path.join(ROOT, d), os.path.join(out, d), dirs_exist_ok=True)
    art = os.path.join(ROOT, v['art'])
    for f in os.listdir(art): shutil.copy(os.path.join(art, f), os.path.join(out, f))
    print('built', key)
