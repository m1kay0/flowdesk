import React from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter,Routes,Route,Link} from 'react-router-dom';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {useTranslation} from 'react-i18next';
import './i18n';
import './style.css';
const client=new QueryClient();
function Screen({heading,fields,action}:{heading:string;fields:string[];action:string}){const {t}=useTranslation();return <section><h1>{t(heading)}</h1><form onSubmit={e=>e.preventDefault()}>{fields.map(f=><label key={f}>{t(f)}<input type={f==='password'?'password':f==='email'?'email':f==='due'?'date':'text'}/></label>)}<button type="button" disabled>{t(action)}</button></form><p>{t('notice')}</p></section>}
function App(){const {t,i18n}=useTranslation();return <><header><strong>FlowDesk</strong><button onClick={()=>void i18n.changeLanguage(i18n.language==='en'?'ru':'en')}>RU / EN</button></header><nav>{[['/','sign'],['/reset','reset'],['/tasks/new','create'],['/tasks/demo','details']].map(([p,k])=><Link key={p} to={p}>{t(k)}</Link>)}</nav><main><Routes><Route path="/" element={<Screen heading="sign" fields={['email','password']} action="sign"/>}/><Route path="/reset" element={<Screen heading="reset" fields={['email']} action="send"/>}/><Route path="/tasks/new" element={<Screen heading="create" fields={['title','description','assignee','due','priority']} action="create"/>}/><Route path="/tasks/demo" element={<Screen heading="details" fields={['assignee','due','priority','status']} action="save"/>}/></Routes></main></>}
createRoot(document.getElementById('root')!).render(<React.StrictMode><QueryClientProvider client={client}><BrowserRouter><App/></BrowserRouter></QueryClientProvider></React.StrictMode>);
