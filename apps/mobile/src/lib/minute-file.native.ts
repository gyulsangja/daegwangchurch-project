import {Platform,Share} from 'react-native';
import {StorageAccessFramework as storage,writeAsStringAsync} from 'expo-file-system/legacy';
export async function sendMinute(text:string,filename:string,share:boolean){
 if(share||Platform.OS!=='android'){await Share.share({message:text});return;}
 const folder=await storage.requestDirectoryPermissionsAsync();
 if(!folder.granted)return;
 const uri=await storage.createFileAsync(folder.directoryUri,filename,'text/plain');
 await writeAsStringAsync(uri,'\ufeff'+text);
}