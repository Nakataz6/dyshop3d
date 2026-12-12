# DY SHOP 3D

Сайт за 3D печат по поръчка (Bambu Lab A1 Combo). Цялата страница е в `index.html`.

## Контролен център

`admin.html` – качване на изделия (снимка, име, цена), цени, цветове и контакти.
Промените се записват в `data.json` и `images/` чрез GitHub ключ (Contents: Read and write само за това хранилище).

## Android

`android/` – две приложения от един код: **DY SHOP 3D** (сайтът) и **DY Контрол** (контролният център).
GitHub Actions ги сглобява при промяна и ги качва в release `app`:
- https://github.com/Nakataz6/dyshop3d/releases/download/app/DY-SHOP-3D.apk
- https://github.com/Nakataz6/dyshop3d/releases/download/app/DY-Kontrol.apk
