import React,{useState} from 'react';
import {View,Text,TextInput,TouchableOpacity,ScrollView,Platform,Modal,KeyboardAvoidingView} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {X} from 'lucide-react-native';
import {dateKey,local} from './stockBook';
 
export const C={green:'#0A4D3C',green2:'#1B6B50',bg:'#F4F7F6',white:'#fff',text:'#132F29',muted:'#61756E',border:'#DBE6E1',pale:'#E3F2EB',red:'#B43232',amber:'#966000'};
export const row={flexDirection:'row',alignItems:'center',gap:9};
export const card={backgroundColor:C.white,borderWidth:1,borderColor:C.border,borderRadius:18,padding:15,gap:12,shadowColor:C.green,shadowOffset:{width:0,height:3},shadowRadius:10,shadowOpacity:0.055,elevation:2};
export const money=n=>n==null?'Unpriced':'₹'+n.toLocaleString('en-IN',{maximumFractionDigits:2});
export function T({children,bold,size=14,color=C.text,style}) {
  return <Text style={[{fontSize:size,fontWeight:bold?'700':'400',color},style]}>{children}</Text>;
}
export function Btn({title,onPress,light,danger,flex,disabled,icon}) {
  const color=danger?C.red:C.green;
  return <TouchableOpacity accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={[row,{flex:flex?1:undefined,opacity:disabled?0.45:1,justifyContent:'center',paddingHorizontal:10,minHeight:45,paddingVertical:9,borderRadius:13,backgroundColor:light?(danger?'#FCEBEB':C.pale):color}]}>
    {icon}<T bold color={light?color:C.white} style={{flexShrink:1,textAlign:'center'}}>{title}</T>
  </TouchableOpacity>;
}
export function Field({label,value,onChangeText,num,placeholder}) {
  return <View style={{gap:6}}>{label&&<T bold size={13}>{label}</T>}
    <TextInput accessibilityLabel={label||placeholder} placeholder={placeholder} placeholderTextColor={C.muted}
      keyboardType={num?'decimal-pad':'default'} value={String(value??'')} onChangeText={onChangeText}
      style={{backgroundColor:C.white,borderColor:C.border,borderWidth:1,borderRadius:12,minHeight:47,paddingHorizontal:13,color:C.text,fontSize:15}}/>
  </View>;
}
export function Choices({options,value,set,label}) {
  return <View style={{gap:8}}>{label&&<T size={13} bold>{label}</T>}
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:7}}>
      {options.map(x=><TouchableOpacity key={x} onPress={()=>set(x)} style={{paddingHorizontal:14,paddingVertical:11,borderRadius:22,backgroundColor:x===value?C.green:C.white,borderWidth:1,borderColor:x===value?C.green:C.border}}>
        <T size={13} bold color={x===value?C.white:C.muted}>{x}</T></TouchableOpacity>)}
    </ScrollView></View>;
}
export function Day({label,value,set,min}) {
  const [open,show]=useState(false);
  if(Platform.OS==='web')return <View><T>{label}</T><input type="date" min={min} max={dateKey()} value={value} onChange={e=>{if(e.target.value)set(e.target.value)}}/></View>;
  return <View><Btn light title={label+' · '+value} onPress={()=>show(!open)}/>
    {open&&<DateTimePicker value={local(value)} maximumDate={new Date()} minimumDate={min?new Date(min+'T00:00:00'):undefined}
      mode="date" display={Platform.OS==='ios'?'inline':'default'} onChange={(_,d)=>{if(Platform.OS!=='ios')show(false);if(d)set(dateKey(d))}}/>}</View>;
}
export function Sheet({title,close,children}) {
  const insets=useSafeAreaInsets();
  return <Modal transparent visible animationType="slide" onRequestClose={close}>
    <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={{flex:1,backgroundColor:'#061F1A88',justifyContent:'flex-end'}}>
      <View style={{maxHeight:'90%',backgroundColor:C.bg,borderTopLeftRadius:25,borderTopRightRadius:25,padding:19,paddingBottom:Math.max(18,insets.bottom)}}>
        <View style={[row,{marginBottom:14}]}><T size={20} bold style={{flex:1}}>{title}</T>
          <TouchableOpacity accessibilityLabel="Close" onPress={close} hitSlop={10}><X color={C.green}/></TouchableOpacity></View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:13,paddingBottom:12}}>{children}</ScrollView>
      </View>
    </KeyboardAvoidingView></Modal>;
}
