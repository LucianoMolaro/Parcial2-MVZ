import { Fragment, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BsCalendarDate, BsClock, BsDot } from 'react-icons/bs';
import { useAuthUser } from '../../context/AuthContext';
import { Pedido } from '../../models/Pedido';
import { useWebSocket } from '../../context/WebSocketContext';

const ESTADO_LABEL: Record<string, string> = {
  PENDIENTE: 'Confirmado',
  CONFIRMADO: 'Confirmado',
  EN_PREP: 'En preparación',
  EN_CAMINO: 'En camino',
  ENTREGADO: 'Entregado',
  CANCELADO: 'Cancelado',
};

export default function PaginaPedidos() {


  return (
    <Fragment>
      <div className="min-h-screen bg-[#FAFAFA] flex justify-center gap-2">    
        <div className="w-4/5 mx-auto py-6 space-y-4 sm:w-3/5">
          <div>
            <h1 className="text-xl font-extrabold text-[#1E1E24] tracking-tight sm:text-2xl">Mis 
              <span className="text-[#E63946]"> pedidos</span>
            </h1>
          </div>
          <div className=''>
            <article className='bg-white w-full h-20 rounded-2xl flex flex-row p-3 items-center'> 
              <img src="" alt="imagen" className='h-14 w-14 object-contain rounded-2xl bg-black' />
              
              
            </article>  
            
            
          
            
            
            
          </div>
        </div>
      </div>
    </Fragment>
  );
}