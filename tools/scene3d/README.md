# Kafe sahnasini qayta yasaş

`public/scene3d/cafe/` fayllari şu skriptlar bilan Blender’da (Python moduli sifatida) yasalgan. Sayt yiğilişida işlatilmaydi.

1. `pip install bpy numpy pillow scipy`; `@ara3d/data`, `@pmndrs/assets`, `@gltf-transform/cli` npm paketlari (yöllar `human.py`, `scene.py`, `pub.sh` boşida).
2. `python tex.py && python tex2.py`: teksturalar.
3. `python char.py boy && python char.py waiter`: Blender sahnasida örin va soya uçun turadigan yordamçi gavdalar. Saytdagi qahramonlar bulardan emas.
4. `python scene.py preview --sim`, keyin `python scene.py preview`: dasturxon va sinov surati.
5. `python scene.py bake <glb|room|cloth|env|view>`: modellar va yoruğlik.
6. `bash pub.sh`: siqiş va `public/scene3d/cafe/` ga yoziş.

## Qahramonlar (`public/scene3d/cafe/person/`)

Bola va yigit alohida skriptlar bilan yasalgan: yuz va mimika ICT-FaceKit modelidan (oğirliklari biz tanlagan, haqiqiy odam surati işlatilmagan), tana MakeHuman’dan, kiyim simulyatsiyasi, soç va döppi özimizniki. Skriptlar va oraliq fayllar loyiha papkasida: `3d-sahna/yangi-odamlar/manba/skan-asosida/` (`ict/kafe.sh` kafe uçun modelni yiğadi). Materiallari `src/components/scene3d/person.ts` da.
