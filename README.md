# ReplAIer - AI-Powered Reply Assistant

A Chrome browser extension that helps you generate AI-powered replies. Paste text into the extension popup, choose a style, and get a reply ready to copy.

## Features

- **Popup-based**: Everything happens in the extension popup - no floating buttons
- **Paste Any Text**: Enter any text to get an AI reply
- **Style Presets**: Professional, Friendly, Concise, Helpful, Fix grammar, Follow-up
- **Custom Instructions**: Add your own directions (e.g., "keep it under 50 words")
- **One-Click Copy**: Copy the generated reply to clipboard
- **Google Gemini**: Model list loads live from your API key; automatically switches to a working model if one is retired

## Installation

1. Open `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked**
4. Select the `ReplAIer` folder

## Setup

1. Click the ReplAIer toolbar icon
2. Click **"Set API Key"** (opens the settings page)
3. Enter your **Google Gemini API key** from [makersuite.google.com](https://makersuite.google.com)
4. Click **Save Settings**
5. Reopen the popup - the text fields now appear

## How to Use

1. Click the ReplAIer toolbar icon
2. **Paste the text** you want to reply to
3. **Pick a style** (Professional, Friendly, Concise, Helpful, Fix grammar, Follow-up)
4. **Optionally add custom instructions** (e.g., "mention I'm available Friday")
5. Click **"Generate Reply"**
6. Click **"Copy to clipboard"** and paste it wherever you need

## Requirements

- Google Gemini API key
- Chrome 88+
- Internet connection

## License

MIT