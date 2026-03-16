# Multilingual Mandi 🌾

A web platform designed to empower local vendors by providing **AI-driven price discovery and negotiation insights** in multiple languages.
The platform helps make local markets more **transparent, inclusive, and efficient** by enabling vendors to easily access market prices using voice interaction.

---

## 🚀 Live Demo

👉 **View the Application**

https://multilingual-mandi-xi.vercel.app/

---

## 📸 Screenshots

### Home Interface
![Home Interface](docs/screenshots/Home.png)

### Features
![Features](docs/screenshots/Features.png)

### Voice Input
![Voice Input](docs/screenshots/voiceinput.png)

---

## ✨ Features

* 🎤 **Voice-First Interaction**
  Vendors can speak their queries instead of typing.

* 🌐 **Multilingual Support**
  Supports Hindi and regional languages for accessibility.

* 💰 **AI-Powered Price Discovery**
  Quickly retrieves relevant market prices.

* 🤝 **Negotiation Assistance**
  Suggests fair pricing during buyer negotiations.

* 📱 **Mobile-Friendly Design**
  Optimized for smartphones commonly used by vendors.

* ⚡ **Fast & Lightweight**
  Built with modern tools for performance and scalability.

---

## 🏗️ Architecture

```text
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Vendor Speaks │────▶│  Web Speech API  │────▶│  Gemini 2.5 AI  │
│   (Hindi/Local) │     │  (Voice-to-Text) │     │  (Intent Parse) │
└─────────────────┘     └──────────────────┘     └────────┬────────┘
                                                          │
┌─────────────────┐     ┌──────────────────┐              │
│  Voice Response │◀───│  Price Engine    │◀─────────────┘
│  (Text-to-Speech)│    │  (Market Data)   │
└─────────────────┘     └──────────────────┘
```

### Architecture Flow

1. **Vendor speaks** a query in Hindi or a regional language.
2. **Web Speech API** converts speech into text.
3. **Gemini AI** processes the query to extract intent (crop, market, negotiation).
4. **Price Engine** retrieves relevant market price data.
5. The system generates a response.
6. **Text-to-Speech** converts the response back into voice for the vendor.

---

## 🛠️ Tech Stack

### Frontend

* React
* TypeScript
* Vite

### AI & Voice Processing

* Web Speech API
* Gemini AI

### Development Tools

* ESLint
* Node.js
* npm

---

## 📂 Project Structure

```
multilingual-mandi
│
├── docs/                  # Documentation and screenshots
│   └── screenshots/
│
├── public/                # Static assets
├── src/                   # Application source code
│
├── index.html             # Main HTML entry point
├── package.json           # Dependencies and scripts
├── package-lock.json
├── vite.config.ts         # Vite configuration
├── tsconfig.json          # TypeScript configuration
├── tsconfig.app.json
├── tsconfig.node.json
├── eslint.config.js       # Linting rules
├── .gitignore
└── README.md
```

---

## ⚙️ Installation & Setup

### Clone the repository

```
git clone https://github.com/your-username/multilingual-mandi.git
cd multilingual-mandi
```

### Install dependencies

```
npm install
```

### Run development server

```
npm run dev
```

Application runs at:

```
http://localhost:5173
```

---

## 🏗️ Build for Production

```
npm run build
```

Preview the production build:

```
npm run preview
```

---

## 🌍 Future Improvements

* Integration with **real-time mandi price APIs**
* Support for **more regional languages**
* **Offline functionality** for low-connectivity areas
* Advanced **AI negotiation recommendations**
* Integration with **government agricultural datasets**

---

## 🤝 Contributing

Contributions are welcome.
Feel free to open issues or submit pull requests to improve the project.

---

## 👨‍💻 Author

Developed to explore **AI-powered digital solutions for local marketplaces** and improve accessibility for small vendors.
