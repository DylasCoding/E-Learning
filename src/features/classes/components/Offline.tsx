import {useQuery} from '@tanstack/react-query'
import {Button,Card} from '@/components/ui'
import {LocalFile} from '@/components/ui/Attachments'
import {Page,Heading,Result} from '@/components/layout/Resource'
import {useAuthStore} from '@/store/useAuthStore'
import {downloads,forget} from '@/services/storage/lessons'

export function Offline({cachedId}:{cachedId?:string}){
 const user=useAuthStore(s=>s.user)
 const id=cachedId??user?.id
 const query=useQuery({queryKey:['downloads',id],enabled:!!id,queryFn:()=>downloads(id!,!!user),staleTime:0})
 return <Page title="Bài học ngoại tuyến"><Result query={query} empty="Chưa có tệp được tải trên thiết bị này">{rows=>rows.map(entry=><Card key={entry.uri} className="gap-2"><Heading>{entry.title}</Heading><LocalFile mime={entry.mime} uri={entry.uri}/><Button variant="ghost" label="Xóa bản tải" onPress={()=>{forget(entry);void query.refetch()}}/></Card>)}</Result></Page>
}
