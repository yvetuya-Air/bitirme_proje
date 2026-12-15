import { resetSecurityResponse } from '../store/securityResponse';
import { translateNode, useLanguage } from '../i18n/index.js';
import { createContext, useContext, useEffect, useState } from 'react';
import { loginUser, registerUser, logoutUser, getCurrentUser, setAccessToken, apiErrorMessage } from '../services/api';
const AuthContext = createContext(null);
export function AuthProvider({children}) { useLanguage();
 const [user,setUser]=useState(null);
 const [loading,setLoading]=useState(true);
 const [sessionError, setSessionError] = useState('');
 useEffect(() => {
  function invalidate(event) {
   if (sessionStorage.getItem('bg_access_token') !== event.detail.token) return;
   sessionStorage.removeItem('bg_access_token');
   setAccessToken(null);
   setUser(null);
   setSessionError(event.detail.message);
   resetSecurityResponse();
  }
  window.addEventListener('bg-session-invalid', invalidate);
  return () => window.removeEventListener('bg-session-invalid', invalidate);
 }, []);
 useEffect(()=>{const token=sessionStorage.getItem('bg_access_token');if(!token){setLoading(false);return;}setAccessToken(token);getCurrentUser(token).then(setUser).catch(error => { setSessionError(apiErrorMessage(error)); setAccessToken(null); }).finally(()=>setLoading(false));},[]);
 async function login(username,password){setSessionError('');resetSecurityResponse();const response=await loginUser({username,password});sessionStorage.setItem('bg_access_token',response.access_token);setAccessToken(response.access_token);try{const profile=await getCurrentUser(response.access_token);setUser(profile);return true;}catch(e){sessionStorage.removeItem('bg_access_token');setAccessToken(null);throw e;}}
 async function register(username,password){return registerUser({username,password});}
 async function logout(){setSessionError('');resetSecurityResponse();const token=sessionStorage.getItem('bg_access_token');sessionStorage.removeItem('bg_access_token');setAccessToken(null);setUser(null);if(token)try{await logoutUser(token);}catch{} }
 return <AuthContext.Provider value={{user,loading,sessionError,login,register,logout,isDemo:false}}>{translateNode(children)}</AuthContext.Provider>;
}
export const useAuth=()=>useContext(AuthContext);
