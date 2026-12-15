import LanguageSelector from '../components/LanguageSelector';
import { translate, translateNode, useLanguage } from '../i18n/index.js';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiErrorMessage } from '../services/api';
import Logo from '../components/Logo';
export default function Login(){ useLanguage();
 const {user,login,register,sessionError}=useAuth(),navigate=useNavigate();
 const [username,setUsername]=useState(''),[password,setPassword]=useState(''),[mode,setMode]=useState('login'),[loading,setLoading]=useState(false),[error,setError]=useState(''),[success,setSuccess]=useState('');
 if(user)return <Navigate to="/dashboard" replace/>;
 async function submit(e){e.preventDefault();setLoading(true);setError('');setSuccess('');try{if(mode==='register'){await register(username,password);setMode('login');setSuccess('Compte créé. Connectez-vous.');}else{await login(username,password);navigate('/dashboard');}}catch(e){setError(apiErrorMessage(e));}finally{setLoading(false);}}
 return <main className="min-h-screen bg-[#081226] text-white flex items-center justify-center p-5"><div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0b1830] p-8"><div className="flex items-center justify-between gap-3"><Logo/><LanguageSelector/></div><h1 className="text-2xl font-bold mt-8">{translateNode(mode==='login'?'Connexion sécurisée':'Créer un compte')}</h1><p className="text-sm text-slate-400 mt-2">{translate("Authentification réelle via FastAPI")}</p><form className="space-y-4 mt-7" onSubmit={submit}><label className="block text-sm">{translate("Nom d’utilisateur")}<input className="field mt-2" required value={username} onChange={e=>setUsername(e.target.value)} minLength={3}/></label><label className="block text-sm">{translate("Mot de passe")}<input className="field mt-2" type="password" autoComplete={mode==='login'?'current-password':'new-password'} required maxLength={128} minLength={mode==='register'?12:1} value={password} onChange={e=>setPassword(e.target.value)}/></label>{translateNode((error || (!success && sessionError))&&<p role="alert" className="text-rose-300 text-sm">{translateNode(error || sessionError)}</p>)}{translateNode(success&&<p className="text-emerald-300 text-sm">{translateNode(success)}</p>)}<button disabled={loading} className="btn-primary w-full justify-center" type="submit">{translateNode(loading?'Veuillez patienter…':mode==='login'?'Se connecter':'S’inscrire')}</button></form><button className="text-cyan-300 text-sm mt-5" onClick={()=>{setMode(mode==='login'?'register':'login');setError('');}}>{translateNode(mode==='login'?'Créer un compte':'J’ai déjà un compte')}</button></div></main>;
}
