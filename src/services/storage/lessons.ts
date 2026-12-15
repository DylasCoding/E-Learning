import {Directory,File,Paths} from 'expo-file-system'
import {Platform} from 'react-native'
import {apiClient,HttpClientError} from '@/services/api'

type Entry={title:string;lessonId:string;mime:string;uri:string;expires:number;manifest:File}
export function cleanLessons(id:string){
 if(Platform.OS==='web')return
 const dir=new Directory(Paths.document,'learning-'+id)
 if(dir.exists)dir.delete()
}
export function forget(entry:Entry){
 const f=new File(entry.uri)
 if(f.exists)f.delete()
 if(entry.manifest.exists)entry.manifest.delete()
}
export async function downloads(id:string,online:boolean){
 const output:Entry[]=[]
 if(Platform.OS==='web')return output
 const dir=new Directory(Paths.document,'learning-'+id)
 if(!dir.exists)return output
 for(const f of dir.list()){
 if(!(f instanceof File)||!f.name.endsWith('.json'))continue
 const item:Entry={...JSON.parse(await f.text()),manifest:f}
 if(!item.uri.startsWith(dir.uri)||!new File(item.uri).exists)continue
 if(item.expires<=Date.now()){forget(item);continue}
 if(online){
 try{await apiClient.post('/files/'+f.name.slice(0,-5)+'/ticket',{})}
 catch(e){if(e instanceof HttpClientError&&[403,404].includes(e.status)){forget(item);continue}}
 }
 output.push(item)
 }
 return output
}
