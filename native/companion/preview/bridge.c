#include <node_api.h>
#include <stdlib.h>
#include <string.h>

extern char *pawStudio(void *view, const char *message);

// The BrowserWindow handle is obtained in Electron main, never via IPC.
static napi_value dispatch(napi_env env, napi_callback_info args) {
    napi_value argv[2], result;
    size_t count=2, length=0;
    void *data=NULL, *view=NULL;
    char command[192];
    napi_get_undefined(env, &result);
    if (napi_get_cb_info(env,args,&count,argv,NULL,NULL)!=napi_ok || count!=2 ||
        napi_get_buffer_info(env,argv[0],&data,&length)!=napi_ok || length!=sizeof(view) ||
        napi_get_value_string_utf8(env,argv[1],command,sizeof(command),&length)!=napi_ok ||
        length>=sizeof(command)-1) return result;
    memcpy(&view,data,sizeof(view));
    if (view) {
        char *info=pawStudio(view,command);
        if (info) {
            napi_create_string_utf8(env,info,NAPI_AUTO_LENGTH,&result);
            free(info);
        }
    }
    return result;
}
static napi_value init(napi_env env, napi_value exports) {
    napi_value call;
    napi_create_function(env,"play",NAPI_AUTO_LENGTH,dispatch,NULL,&call);
    napi_set_named_property(env,exports,"play",call);
    return exports;
}
NAPI_MODULE(PawStudio,init)
