-- La primera versión de la demo cargaba datos de transferencia de ejemplo que podían parecer reales.
-- Si siguen ahí, se vacían para que las dueñas carguen los verdaderos.
update settings set value = ''
where (key = 'transferencia_alias' and value = 'kirkira.ceramica')
   or (key = 'transferencia_cbu' and value = '0000003100012345678901')
   or (key = 'transferencia_titular' and value = 'Kirkira Cerámica')
   or (key = 'whatsapp_taller' and value = '5491144444444');
