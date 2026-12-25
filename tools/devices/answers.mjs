// What people type into a search box to reach a /devices/<id>/ page, answered on the page: its <title>, its description and
// the first paragraphs under the h1 (tools/devices/device.mjs). A device without an entry keeps the pattern of its kind
// (`device.title` and `device.desc` in en.mjs / zh.mjs).
//
// The words come from Search Console (2026-09-24 to 2026-12-22): "leap motion controller 2", "dante virtual soundcard", "dvs",
// "hc-sr501 pinout". Each answer says three things: does it need a driver, how does it connect, what does a page in the
// browser get from it.
//
// The rule of the record holds here too: nothing that is not in it. `sources` are indices into the record's own `sources`
// (for a part: the datasheets in packages/hw/parts.js), and the page links them after the paragraph. What nobody has checked is
// said as not checked, as in the record's `tbd`.

export const ANSWERS = {
  'ultraleap-leap-motion-controller-2': {
    title: {
      en: 'Leap Motion Controller 2: driver, setup & browser use — open-audiovisual',
      zh: 'Leap Motion Controller 2：驅動安裝、設定與網頁讀手｜open-audiovisual',
    },
    description: {
      en: 'Leap Motion Controller 2 needs Ultraleap Hand Tracking installed. Then plug in USB and read palms, pinch, grab and fingertips in a web page, step by step.',
      zh: 'Leap Motion Controller 2 要先裝 Ultraleap Hand Tracking，再插 USB。網頁能拿到手掌位置、捏合、抓握和指尖，附步驟與程式碼。',
    },
    paragraphs: [
      {
        en: 'The Leap Motion Controller 2 needs software first: install Ultraleap Hand Tracking (Gemini 5.x), then plug the sensor in by USB. Ultraleap lists Windows, macOS and Android XR2, and hands are tracked from 10 cm to 110 cm away.',
        zh: '要先裝軟體：安裝 Ultraleap Hand Tracking（Gemini 5.x），再用 USB 接上 Leap Motion Controller 2。原廠列出的系統是 Windows、macOS 和 Android XR2，追蹤距離是 10 到 110 公分。',
        sources: [0, 1],
      },
      {
        en: 'In the browser, a small bridge on the same computer hands both hands to the page: palm position, pinch, grab, angles and fingertips. The bridge steps on this page are for macOS.',
        zh: '在瀏覽器裡，同一台電腦上的橋接程式會把兩隻手交給網頁：手掌位置、捏合、抓握、角度和指尖。這一頁的橋接步驟是 macOS 的。',
        sources: [1],
      },
    ],
  },

  'audinate-dante-virtual-soundcard': {
    title: {
      en: 'Dante Virtual Soundcard (DVS): ASIO, WDM & Core Audio — open-audiovisual',
      zh: 'Dante Virtual Soundcard（DVS）虛擬音效卡：設定與聲道｜open-audiovisual',
    },
    description: {
      en: 'Dante Virtual Soundcard is software, not a card: ASIO or WDM on Windows, Core Audio on macOS, over wired Ethernet. Channels, trial and browser audio input.',
      zh: 'Dante Virtual Soundcard（DVS）是軟體，不用插音效卡：Windows 走 ASIO 或 WDM，macOS 走 Core Audio，聲音走有線網路。',
    },
    paragraphs: [
      {
        en: 'Dante Virtual Soundcard (DVS) is software, so there is no card to plug in. Once installed, any application can use it as an audio device, through ASIO or WDM on Windows and Core Audio on macOS. The audio travels over the computer’s wired network: up to 64 × 64 channels in Standard, 128 × 128 in Pro, each with a free 30-day trial.',
        zh: 'Dante Virtual Soundcard（DVS，虛擬音效卡）是軟體，不用插任何音效卡。裝好之後，每個軟體都能把它當成音訊裝置：Windows 走 ASIO 或 WDM，macOS 走 Core Audio。聲音走電腦的有線網路，Standard 最多 64 × 64 聲道，Pro 最多 128 × 128，各有 30 天免費試用。',
        sources: [0],
      },
      {
        en: 'In the browser, the code below looks for it among the audio inputs and opens it like a microphone. Whether Chrome lists it, and how many channels a page gets, has not been checked yet: press “Look for it” to see on your computer.',
        zh: '在瀏覽器裡，下面的程式會在音訊輸入裡找它，像麥克風一樣打開。Chrome 會不會列出它、網頁能拿到幾個聲道，還沒有確認過。按「找找看」，就知道你的電腦行不行。',
        sources: [],
      },
    ],
  },

  wled: {
    title: {
      en: 'WLED from a web page: DDP, E1.31 & Art-Net setup — open-audiovisual',
      zh: 'WLED 怎麼從網頁控制：DDP、E1.31、Art-Net 設定｜open-audiovisual',
    },
    description: {
      en: 'WLED runs on the ESP32, so your computer needs no driver, only Wi-Fi. Drive the strip live from a web page over DDP (port 4048), E1.31 or Art-Net.',
      zh: 'WLED 跑在 ESP32 上，電腦不用裝驅動，連上 Wi-Fi 就好。從網頁用 DDP（4048 埠）、E1.31 或 Art-Net 即時推燈條，附設定檔。',
    },
    paragraphs: [
      {
        en: 'WLED is firmware on an ESP32 or ESP8266 that drives LED strips and runs its own webserver, so the computer needs no driver: both only have to be on the same network. It takes live pixels over DDP (UDP port 4048), E1.31, Art-Net, TPM2.net and UDP realtime, and commands over its JSON API, HTTP and MQTT.',
        zh: 'WLED 是燒在 ESP32 或 ESP8266 上的韌體，負責推 LED 燈條，自己就是一個網頁伺服器。電腦不用裝驅動程式，在同一個網路裡就能連。即時燈光走 DDP（UDP 4048 埠）、E1.31、Art-Net、TPM2.net 或 UDP realtime，指令走 JSON API、HTTP 和 MQTT。',
        sources: [0, 1],
      },
      {
        en: 'A web page cannot send UDP by itself. Here the page sends its colours to a small bridge on your computer, and the bridge sends them to the strip as DDP, at most 60 times a second.',
        zh: '網頁自己不能送 UDP。這裡的做法是網頁把顏色交給你電腦上的橋接程式，由它用 DDP 送到燈條，每秒最多 60 次。',
        sources: [3],
      },
    ],
  },

  'pir-hc-sr501': {
    title: {
      en: 'HC-SR501 PIR sensor pinout: VCC, OUT, GND & voltage — open-audiovisual',
      zh: 'HC-SR501 人體紅外線感測器：腳位、電壓與接線｜open-audiovisual',
    },
    description: {
      en: 'HC-SR501 pinout: VCC takes 4.5–20 V (5 V is usual), OUT goes to 3.3 V on motion, GND is ground. Warm-up, delay and range, with the datasheet.',
      zh: 'HC-SR501 有三支腳：VCC 供電 4.5–20 V（常用 5 V），OUT 感應到人時輸出 3.3 V，GND 接地。附暖機、延遲、距離與規格書。',
    },
    paragraphs: [
      {
        en: 'The HC-SR501 has three pins. VCC takes 4.5–20 V (5 V is usual), OUT goes high at 3.3 V when it sees motion, GND is ground. The order of the pins is not confirmed here: read the labels on your board before you wire it. There is no driver to install: OUT is a plain high or low signal.',
        zh: 'HC-SR501 有三支腳：VCC 供電 4.5–20 V（常用 5 V），OUT 感應到人時輸出 3.3 V 高電位，GND 接地。三支腳的排列順序這裡還沒有確認，接線前先看你板子上的標示。不用裝驅動程式，OUT 就是單純的高低電位。',
        sources: [0],
      },
      {
        en: 'Give it about a minute after power-up, when it can trigger falsely up to three times. Two knobs set the delay (5–300 s) and the range (3–7 m). A browser cannot read it directly: a board reads OUT, and OAV checks the wiring.',
        zh: '通電後約一分鐘在暖機，這段時間可能誤觸發 0 到 3 次。板上兩顆旋鈕調延遲（5–300 秒）和感應距離（3–7 公尺）。瀏覽器不能直接讀它，要由開發板讀 OUT。OAV 在這裡做的是檢查接線。',
        sources: [0],
      },
    ],
  },
};

export const ANSWERS_FILE = 'tools/devices/answers.mjs';
export const answerOf = (id) => (Object.hasOwn(ANSWERS, id) ? ANSWERS[id] : null);
