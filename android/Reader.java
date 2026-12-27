package org.guanxiang.reader;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.util.*;

public class Reader extends Activity {
    static final String HOST="appassets.androidplatform.net";
    static final int IMPORT=1, EXPORT=2;
    WebView web;
    ValueCallback<Uri[]> picker;
    byte[] pending;

    boolean local(Uri u) {
        return "https".equals(u.getScheme()) && HOST.equals(u.getAuthority());
    }

    WebResourceResponse asset(Uri u) {
        String path=u.getPath();
        if(local(u) && path!=null && !Arrays.asList(path.split("/")).contains("..") && path.matches("/[a-zA-Z0-9_./-]*")) {
            if(path.endsWith("/"))path+="index.html";
            String ext=path.substring(path.lastIndexOf('.')+1);
            String mime=MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
            switch(ext){
                case "js": mime="text/javascript";break;
                case "css": mime="text/css";break;
                case "html": mime="text/html";break;
                case "json": mime="application/json";break;
                case "woff2": mime="font/woff2";break;
                case "svg": mime="image/svg+xml";break;
                case "wav": mime="audio/wav";break;
            }
            try {
                return new WebResourceResponse(mime==null?"application/octet-stream":mime,
                    mime!=null && mime.startsWith("text/")?"UTF-8":null,
                    getAssets().open("site"+path));
            } catch(IOException ignored) {}
        }
        return new WebResourceResponse("text/plain","UTF-8",404,"Missing",null,new ByteArrayInputStream(new byte[0]));
    }

    void message(String msg){Toast.makeText(this,msg,Toast.LENGTH_LONG).show();}

    public class Exporter {
        @JavascriptInterface public void save(String name,String encoded) {
            if(!Arrays.asList("guanxiang.json","guanxiang.png","notes.md").contains(name))return;
            runOnUiThread(()->{
                if(pending!=null || isFinishing())return;
                try {
                    pending=android.util.Base64.decode(encoded,android.util.Base64.DEFAULT);
                    String mime=name.endsWith(".png")?"image/png":name.endsWith(".json")?"application/json":"text/markdown";
                    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE,name),EXPORT);
                }catch(Exception e){pending=null;message("无法打开保存窗口");}
            });
        }
    }

    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        web=new WebView(this);
        web.setBackgroundColor(0xfff8f5ee);
        android.widget.FrameLayout root = new android.widget.FrameLayout(this);
        root.addView(web);
        root.setOnApplyWindowInsetsListener((v,insets)->{
            v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        setContentView(root);
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setBlockNetworkLoads(true);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        web.addJavascriptInterface(new Exporter(),"GuanxiangFiles");
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                return asset(r.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
                Uri u=r.getUrl();
                if(local(u))return false;
                if(r.isForMainFrame() && r.hasGesture() && "https".equals(u.getScheme())) {
                    try{startActivity(new Intent(Intent.ACTION_VIEW,u));}
                    catch(ActivityNotFoundException e){message("请先安装浏览器");}
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
                if(picker!=null)picker.onReceiveValue(null);
                picker=cb;
                try{
                    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),IMPORT);
                }catch(ActivityNotFoundException e){cb.onReceiveValue(null);picker=null;}
                return true;
            }
        });
        if(state==null || web.restoreState(state)==null)web.loadUrl("https://"+HOST+"/");
    }
    @Override protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        Uri uri=result==RESULT_OK && data!=null?data.getData():null;
        if(uri!=null && !"content".equals(uri.getScheme()))uri=null;
        if(code==IMPORT && picker!=null){
            picker.onReceiveValue(uri==null?null:new Uri[]{uri});picker=null;
        }
        if(code==EXPORT){
            byte[] bytes=pending;pending=null;
            if(uri==null || bytes==null)return;
            final Uri dest=uri;
            new Thread(()->{
                try(OutputStream out=getContentResolver().openOutputStream(dest,"wt")){
                    out.write(bytes);
                }catch(Exception e){runOnUiThread(()->message("保存失败，请重试"));return;}
                runOnUiThread(()->message("文件已保存"));
            }).start();
        }
    }
    @Override public void onBackPressed(){if(web.canGoBack())web.goBack();else super.onBackPressed();}
    @Override protected void onSaveInstanceState(Bundle b){super.onSaveInstanceState(b);web.saveState(b);}
    @Override protected void onDestroy(){web.destroy();super.onDestroy();}
}
