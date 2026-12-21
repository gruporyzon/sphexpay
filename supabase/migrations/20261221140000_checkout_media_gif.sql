-- Fundo do checkout: permite enviar GIF no bucket público de mídia do checkout.
-- Aditiva: só acrescenta um formato; limite de 25 MB, regras de acesso e arquivos existentes não mudam.
update storage.buckets
set allowed_mime_types=array_append(allowed_mime_types,'image/gif')
where id='checkout-media' and allowed_mime_types is not null and not ('image/gif'=any(allowed_mime_types));
