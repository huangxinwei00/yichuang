"""Run after npm run build with a root-path build. Windows, JDK 21, Android SDK 36."""
import os, secrets, subprocess, tempfile, zipfile
from pathlib import Path
os.chdir(Path(__file__).resolve().parent.parent)
sdk=Path(os.environ['ANDROID_HOME'])
bt=sdk/'build-tools/36.0.0'
platform=sdk/'platforms/android-36/android.jar'
jdk=Path(os.environ['JAVA_HOME'])/'bin'
out=Path('.local/apk').resolve()
out.mkdir(parents=True,exist_ok=True)
key=out/'reader.p12'
password=out/'signing.pass'
apk=out/'guanxiang-1.0.0.apk'
def run(*args):
    subprocess.run([str(a) for a in args],check=True)
if not key.exists():
    if not password.exists():password.write_text(secrets.token_hex(32),encoding='ascii')
    run(jdk/'keytool.exe','-genkeypair','-alias','reader','-keystore',key,'-storetype','PKCS12','-storepass:file',password,'-keyalg','RSA','-keysize','3072','-validity','11000','-dname','CN=Guanxiang Offline')
if 'data-root="/"' not in Path('dist/index.html').read_text(encoding='utf8'):raise ValueError('Root build required')
with tempfile.TemporaryDirectory(dir=out) as tmp:
    work=Path(tmp)
    classes=work/'classes'
    classes.mkdir()
    res=work/'res/drawable-nodpi'
    res.mkdir(parents=True)
    (res/'seal.png').write_bytes(Path('dist/icon-512.png').read_bytes())
    run(bt/'aapt2.exe','compile','--dir',work/'res','-o',work/'res.zip')
    raw=work/'base.apk'
    run(bt/'aapt2.exe','link','-I',platform,'--manifest','android/AndroidManifest.xml','-o',raw,work/'res.zip')
    run(jdk/'javac.exe','-encoding','UTF-8','-source','8','-target','8','-bootclasspath',str(platform)+os.pathsep+str(bt/'core-lambda-stubs.jar'),'-d',classes,'android/Reader.java')
    run(jdk/'jar.exe','cf',work/'app.jar','-C',classes,'.')
    run(jdk/'java.exe','-cp',bt/'lib/d8.jar','com.android.tools.r8.D8','--release','--min-api','26','--lib',platform,'--output',work,work/'app.jar')
    with zipfile.ZipFile(raw,'a') as z:
        z.write(work/'classes.dex','classes.dex')
        for p in Path('dist').rglob('*'):
            if p.is_file():
                z.write(p,'assets/site/'+p.relative_to('dist').as_posix(),zipfile.ZIP_STORED if p.suffix in ('.webp','.wav','.woff2') else zipfile.ZIP_DEFLATED)
        for f in ['NOTICE.md','LICENSE']:z.write(f,'assets/'+f)
    run(bt/'zipalign.exe','-f','4',raw,work/'aligned.apk')
    signer=[jdk/'java.exe','-jar',bt/'lib/apksigner.jar']
    run(*signer,'sign','--ks',key,'--ks-pass','file:'+str(password),'--v4-signing-enabled','false','--out',apk,work/'aligned.apk')
    run(*signer,'verify','--verbose','--print-certs',apk)
    run(bt/'zipalign.exe','-c','4',apk)
    with zipfile.ZipFile(apk) as z:
        assert z.testzip() is None
        for p in Path('dist').rglob('*'):
            if p.is_file():assert z.read('assets/site/'+p.relative_to('dist').as_posix())==p.read_bytes()
    print(apk,apk.stat().st_size)

