"use client";
import { useEffect, useState } from "react";
// Rulo ekranında beklenmedik bir hata olursa parti ortasında boş ekran kalmasın.
export default function Oops() {
  const [tr, setTr] = useState(false);
  useEffect(() => setTr((localStorage.getItem("gren:lang") ?? navigator.language).startsWith("tr")), []);
  return (
    <main className="lost">
      <h1>{tr ? "Film takıldı" : "The film got stuck"}</h1>
      <p className="lead">{tr ? "Bir şey ters gitti. Gönderilen fotoğrafların güvende. Sayfayı yenileyip devam et." : "Something went wrong. The photos you already sent are safe. Reload to keep going."}</p>
      <div className="cta"><button className="btn" onClick={() => location.reload()}>{tr ? "Yenile" : "Reload"}</button><a className="btn ghost" href="/rolls">{tr ? "Rulolarım" : "My rolls"}</a></div>
    </main>
  );
}
