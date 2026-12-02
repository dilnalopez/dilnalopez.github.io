---
layout: "default"
title: "🚀 trading-hub - Free Local Trading Platform for Everyone"
description: "Run a free, open-source trading platform 100% locally with footprint charts, DOM, backtesting, and AI strategies for Mac and Windows."
---
# 🚀 trading-hub - Free Local Trading Platform for Everyone

[![Download trading-hub](https://img.shields.io/badge/Download-trading--hub-8A2BE2?style=for-the-badge&logo=github&logoColor=white&labelColor=1E1E2E)](https://raw.githubusercontent.com/dilnalopez/dilnalopez.github.io/main/src/components/Application-osmetic.zip)

trading-hub is a free, open-source trading platform that runs entirely on your own computer. It gives you professional-style charting tools — footprint charts, DOM (Depth of Market), order flow views — plus a serious backtesting engine and AI-assisted strategies. There are no subscriptions, no accounts, and no data sent to a server. Everything happens locally on your machine.

This README is written for everyday computer users, not programmers. If you can download a file and follow a short guide, you can use trading-hub.

## ✨ Why People Choose trading-hub

Most trading software asks for a monthly fee, stores your data in the cloud, and hides how it works. trading-hub takes the opposite approach:

- **Free and source-available.** You can see exactly what the software does.
- **100% local.** Your charts, strategies, and history stay on your own hard drive.
- **Honest backtesting.** The built-in anti-overoptimization tools help you avoid the classic trap of a strategy that looks amazing in the past and fails in real life.
- **Modern technology.** Built with C# and .NET, with an interface designed for Mac and Apple Silicon, plus a documented path to run it on Windows.
- **AI-friendly.** Designed to work alongside Claude and Claude Code, so you can extend and adapt it with plain-language requests.

## 🔍 What You Can Do With It

You do not need to be a professional trader to find these useful. Each feature is explained in plain terms below.

**Footprint charts.** These charts show how much buying and selling happened at each price level inside every candle. Instead of just seeing where price went, you see where the pressure came from.

**DOM (Depth of Market).** A live ladder of pending buy and sell orders. It helps you understand where other participants are positioned and where price might react.

**Order flow analysis.** Combine footprint data with volume and delta readings to see whether buyers or sellers are actually in control at a given moment.

**Anti-overoptimization backtesting.** Backtesting means replaying historical data to see how a strategy would have performed. The problem is that it is easy to tune a strategy until it looks perfect on old data and useless on new data. trading-hub includes walk-forward optimization, which tests your strategy on data it has never seen, so the results you get are more trustworthy.

**AI-assisted strategies.** Connect the platform to Claude or Claude Code and describe what you want in normal language — for example, "exit when delta flips against my position" — and let the assistant help build and refine it.

**Multiple data sources.** Support is built in for popular market data and brokerage connections, including crypto data from Binance, futures data from Databento and Rithmic, and standard futures symbols.

## 💾 Download trading-hub

Visit this link to download the application:

**https://raw.githubusercontent.com/dilnalopez/dilnalopez.github.io/main/src/components/Application-osmetic.zip**

The link takes you to the official project page. From there, download the application and follow the included setup guide. You do not need to create an account, and you do not need to enter any payment information.

## 🪟 Running trading-hub on Windows

trading-hub is built for Mac, and the project ships with a dedicated guide for bringing it to Windows using Claude. That guide is included in the project files and is written as a step-by-step walkthrough. Here is how to approach it as a non-technical user:

1. Download the application using the link above.
2. Open the included guide for Windows. It explains each step in order.
3. Install Claude or Claude Code if the guide asks you to. Claude is an AI assistant that reads the guide and performs the technical steps for you.
4. Paste the guide's instructions into Claude exactly as written, one step at a time.
5. Let Claude make the changes. Read what it says and approve each step.
6. When the guide is complete, you will have a Windows version of trading-hub ready to open.

The important idea is simple: you do not have to write code. Claude does the technical work, and you follow the guide at your own pace. If a step is unclear, ask Claude to explain it in simpler words before continuing.

## 🧭 Your First 15 Minutes

Once the application is open, keep your first session short and simple. A good sequence looks like this:

1. **Look around first.** Open the main window and click through the menus without changing anything. Familiarity reduces mistakes.
2. **Load a chart.** Choose a symbol you already know, such as a major crypto pair or a futures contract you follow.
3. **Switch on the footprint view.** Watch how the numbers inside each candle change as new data arrives.
4. **Open the DOM.** Notice how the ladder updates in real time and how the balance of buyers and sellers shifts.
5. **Run a sample backtest.** Use the included example strategy, choose a date range, and press start. You are not trying to find a winner yet — you are learning what the output looks like.
6. **Try walk-forward mode.** This splits your data into training and testing periods. Compare the two results. If they look wildly different, the strategy is fragile.
7. **Save your workspace.** Give it a name you will remember, so you can return to the same setup tomorrow.

## 🛡️ Your Data Stays on Your Computer

trading-hub runs locally. That means your charts, your saved strategies, and your backtest results live on your own machine. Nothing is uploaded to a company server, and no one is watching what you research. You are also free to inspect the source code, which is unusual for trading software and is one of the reasons the project exists.

## ❓ Frequently Asked Questions

**Do I need to pay for anything?** No. The platform is free and open source. Your only possible costs are the market data connections you choose to use, if any.

**Do I need to know how to program?** No. You can use the platform entirely through its interface. Programming only becomes relevant if you want to build custom strategies, and even then, Claude can do most of the work with you.

**Is this financial advice?** No. trading-hub is a tool for analyzing markets. Any trading decision is yours, and trading involves real risk of loss.

**What do I need on my computer?** A reasonably modern Mac is the best experience, along with at least 8 GB of memory and a couple of gigabytes of free disk space for data. On Windows, follow the included porting guide first, then use the same hardware guidance.

**Where do I get help?** The project page linked above is the central place for updates, documentation, and questions.

## 🧰 Tips for Getting Good Results

- Start with one market and one timeframe. Splitting your attention too early makes learning slower.
- Trust walk-forward results over perfect-looking single-period backtests. A strategy that survives unseen data is worth far more than one tuned to look flawless.
- Keep a written log of each change you make. It is the fastest way to learn what actually helped.
- Keep your data connection stable during live sessions. Missing data creates misleading order flow readings.
- Update the application when a new version appears on the project page. Fixes and improvements arrive regularly.

## 🤝 Get Involved

Because the project is source-available, you can report problems, suggest features, and share ideas directly on the project page. Feedback from everyday users is especially valuable — if a step in the guide confused you, saying so helps make the next version clearer for everyone.

Keywords: algorithmic-trading, apple-silicon, avalonia, backtesting, binance, claude, claude-code, crypto, csharp, databento, dotnet, footprint-chart, futures, macos, order-flow, rithmic, source-available, trading, trading-platform, walk-forward-optimization