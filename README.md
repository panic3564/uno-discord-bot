# UNO Discord Bot

A feature-rich Discord bot that allows users to play the popular card game **UNO** directly in Discord! Play against AI opponents, challenge your friends, or mix both in games of up to 4 players.

## Features

- ✅ Play UNO with friends in Discord
- ✅ Play against AI opponents with different difficulty levels (Easy, Medium, Hard)
- ✅ Mix of human players and AI bots (up to 4 players total)
- ✅ Support for all UNO special cards (Skip, Reverse, Draw 2, Wild, Wild Draw 4)
- ✅ Automatic turn management
- ✅ Real-time game status updates in a dedicated thread
- ✅ Easy-to-use slash commands
- ✅ Team mode with alternating teams (A vs B)
- ✅ Teammates can view each other's hands
- ✅ UNO call-out feature with 2-card penalty (works on humans and AI bots)
- ✅ Docker support with automatic builds to GHCR
- ✅ Automatic game start when full (4 players) or after a configurable timeout
- ✅ Turn timeout for absent human players
- ✅ Game state persists across restarts
- ✅ Player statistics with `/uno-stats`: games, wins, team games, bad luck, and card totals
- ✅ AI takeover when a human leaves a running game

## Table of Contents

- [Configuration](#configuration)
- [Setup Guide](#setup-guide)
- [Installation](#installation)
- [Usage](#usage)
- [Game Rules](#game-rules)
- [Team Mode](#team-mode)
- [AI Difficulty Levels](#ai-difficulty-levels)
- [Project Structure](#project-structure)
- [Development](#development)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

## Configuration

### Environment Variables

The bot uses the following environment variables:

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DISCORD_TOKEN` | ✅ Yes | - | Your Discord bot token from the Developer Portal |
| `CLIENT_ID` | ✅ Yes | - | Your bot's Client ID from the Developer Portal |
| `GUILD_ID` | ✅ Yes | - | Your server ID; slash commands register instantly in this server (global registration happens as well) |
| `BOT_NAME` | ❌ No | `UNO Discord Bot` | Bot display name |
| `BOT_STATUS` | ❌ No | `Playing UNO with you!` | Bot status message |
| `GAME_START_TIMEOUT_MINUTES` | ❌ No | `2` | Minutes before a waiting game auto-starts (whole numbers only; non-positive or non-numeric values fall back to the default) |
| `TURN_TIMEOUT_SECONDS` | ❌ No | `120` | Seconds a human player has to act before being skipped (whole numbers only; non-positive or non-numeric values fall back to the default) |
| `PERSISTENCE_FILE` | ❌ No | `./data/games.json` | Path where game state is saved so restarts do not lose games |
| `STATS_FILE` | ❌ No | `./data/stats.json` | Path where player statistics are saved |

> **⚠ Important:** On startup, this bot will **overwrite all existing slash commands** for your bot application (both globally and in the configured guild). This means any slash commands not defined in this repository's `src/commands/` directory will be removed. Use a dedicated Discord application for this bot.

## Setup Guide

### Prerequisites

- **For Node.js**: Node.js 18.0 or higher (recommend: Node.js 20+)
- **For Docker**: Docker and Docker Compose
- A Discord account
- A Discord server to test the bot

### Step 1: Create a Discord Application

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications)
2. Click **"New Application"** and give it a name (e.g., "UNO Bot")
3. Go to the **"Bot"** tab in the left sidebar
4. Click **"Add Bot"** and confirm
5. Under **"Token"**, click **"Copy"** to copy your bot token

### Step 2: Invite the Bot to Your Server

1. Go to **"OAuth2"** > **"URL Generator"**
2. Select **"bot"** and **"applications.commands"** in the Scopes section
3. Under **Bot Permissions**, select:
   - Send Messages
   - View Channels
   - Read Message History
   - Use Slash Commands
   - Create Public Threads (needed for game threads)
   - Send Messages in Threads
4. Copy the generated URL
5. Open the URL in your browser, select your server, and authorize

### Step 3: Get Your Bot Credentials

Note down the following from the Discord Developer Portal:
- **Bot Token** (from Step 1)
- **Client ID** (found in the "General Information" tab)
- **Guild ID** (your server ID — enable Developer Mode in Discord, then right-click your server name and "Copy ID")

---

## Installation

### Option A: Running Directly with Node.js

```bash
# Clone the repository
git clone https://github.com/panic3564/uno-discord-bot.git
cd uno-discord-bot

# Configure
cp .env.example .env
# Edit .env and fill in DISCORD_TOKEN, CLIENT_ID, GUILD_ID

# Install dependencies
npm install

# Start the bot
npm start
```

For development with auto-restart on file changes:

```bash
npm run dev
```

### Option B: Running with Docker Compose

```bash
# Clone and configure
git clone https://github.com/panic3564/uno-discord-bot.git
cd uno-discord-bot
cp .env.example .env
# Edit .env with your credentials

# Build and start
docker-compose up -d

# View logs
docker-compose logs -f uno-discord-bot

# Stop
docker-compose down

# Update
git pull && docker-compose up -d --build
```

Game state and stats are persisted to `./data/` on the host.

### Option C: Using Pre-built Docker Images from GHCR

Images are automatically built and pushed to GitHub Container Registry on every push to `main`.

```bash
docker pull ghcr.io/panic3564/uno-discord-bot:main
```

```bash
docker run -d \
  --name uno-discord-bot \
  -e DISCORD_TOKEN=your_token_here \
  -e CLIENT_ID=your_client_id \
  -e GUILD_ID=your_guild_id \
  -e BOT_NAME="UNO Discord Bot" \
  -e BOT_STATUS="Playing UNO with you!" \
  -v ./data:/app/data \
  ghcr.io/panic3564/uno-discord-bot:main
```

Or with Docker Compose:

```yaml
services:
  uno-discord-bot:
    image: ghcr.io/panic3564/uno-discord-bot:main
    container_name: uno-discord-bot
    restart: unless-stopped
    environment:
      - DISCORD_TOKEN=${DISCORD_TOKEN}
      - CLIENT_ID=${CLIENT_ID}
      - GUILD_ID=${GUILD_ID}
      - BOT_NAME=${BOT_NAME:-UNO Discord Bot}
      - BOT_STATUS=${BOT_STATUS:-Playing UNO with you!}
      - GAME_START_TIMEOUT_MINUTES=${GAME_START_TIMEOUT_MINUTES:-2}
      - TURN_TIMEOUT_SECONDS=${TURN_TIMEOUT_SECONDS:-120}
      - PERSISTENCE_FILE=/app/data/games.json
      - STATS_FILE=/app/data/stats.json
    volumes:
      - ./data:/app/data
```

---

## Usage

### Slash Commands

All commands start with `/`. Game commands work both in the original channel and inside the game's dedicated thread.

#### Game Setup Commands

| Command | Description |
|---------|-------------|
| `/uno-start players:<1-4> [bots:<0-3>] [difficulty:<easy/medium/hard>] [teams:<true/false>]` | Create a new UNO game. The creator is automatically added as the first player. |
| `/uno-join` | Join a waiting game in the current channel or its thread |
| `/uno-begin` | Start the game immediately (creator only, or anyone inside the game thread) |
| `/uno-addbot count:<1-3> [difficulty:<easy/medium/hard>]` | Add AI bots to a waiting game (creator only) |
| `/uno-removebot count:<1-3>` | Remove AI bots from a waiting game (creator only) |
| `/uno-status` | Check the current game status (players, card counts, top card, direction, teams) |

#### Game Action Commands

| Command | Description |
|---------|-------------|
| `/uno-hand [player:<@teammate>]` | View your hand (ephemeral). In team mode, also view a teammate's hand. |
| `/uno-play card-number:<number> [color:<red/blue/green/yellow>]` | Play a card from your hand. Color is required for Wild cards. |
| `/uno-draw` | Draw a card from the deck (only when you have no playable cards) |
| `/uno-leave` | Leave your current game. In a waiting game your spot is freed; in a running game an AI bot takes over your hand. |
| `/uno` | Say UNO when you have exactly one card left |
| `/uno-calluno player:<@player>` | Call out a player who forgot to say UNO (2-card penalty). Only the current player can call out. |
| `/uno-calluno bot:<bot name>` | Call out an AI bot who forgot to say UNO (2-card penalty) |

#### General Commands

| Command | Description |
|---------|-------------|
| `/uno-stats [player:<@user>]` | View UNO statistics for yourself or another player (public) |
| `/uno-info` | Display bot information, features, and license |
| `/ping` | Check if the bot is online |
| `/help` | List all available commands |

### Game Flow

1. **Create**: A user runs `/uno-start players:2 bots:1` — a game thread is created automatically.
2. **Join**: Other players run `/uno-join` in the original channel or the game thread.
3. **Start**: The game starts when any of these happens:
   - The game reaches **4 total players** (humans + bots)
   - The `GAME_START_TIMEOUT_MINUTES` timeout expires (default: 2 minutes)
   - The creator runs `/uno-begin`
4. **Play**: Players take turns using `/uno-play` or `/uno-draw`. The current player is indicated in the status message.
5. **UNO**: When a player has 1 card left, they must run `/uno`. If they forget, the current player can call them out with `/uno-calluno` for a 2-card penalty.
6. **Win**: The first player to play all their cards wins. The game ends and stats are recorded.

### Automatic Start

A waiting game starts automatically when:
- **Full**: The game reaches its maximum player count (humans + bots), which is set to the `players` + `bots` values from `/uno-start`
- **Timeout**: `GAME_START_TIMEOUT_MINUTES` (default: 2 minutes) expires with at least 2 total players and at least 1 human

If fewer than 2 total players have joined when the timeout expires, the game is cancelled.

For example, `/uno-start players:2` creates a game that auto-starts as soon as 2 human players have joined. `/uno-start players:2 bots:2` creates a game that auto-starts when 2 humans join (the 2 bots are added immediately at creation).

### Turn Timeout

Human players must act within `TURN_TIMEOUT_SECONDS` (default: 120 seconds). When the timeout expires:
- The absent player draws 1 card
- Their turn is skipped
- An announcement is posted in the game thread

AI players are never subject to the turn timeout. All game actions (playing a card, drawing, saying UNO, making a callout) reset the turn timer.

### Leaving a Game

- **Waiting game**: Your spot is freed. If you were the creator, ownership transfers to the next player. If no humans remain, the game is cancelled.
- **Running game**: An AI bot takes over your hand (keeping your cards, position, and UNO state). The game continues. If no human players remain, the game ends.

## Game Rules

The bot follows standard UNO rules with some house rules:

- Each player starts with **7 cards**
- Players take turns playing cards that match the top card by **color**, **number**, or **symbol**
- If you have no playable card, you must draw one card:
  - If the drawn card is playable, you may play it immediately
  - Otherwise, your turn ends
- Special cards:
  - **Skip**: Next player loses their turn
  - **Reverse**: Reverses direction of play (acts as Skip in a 2-player game)
  - **Draw 2**: Next player draws 2 cards and loses their turn
  - **Wild**: Choose any color
  - **Wild Draw 4**: Choose any color, next player draws 4 cards and loses their turn
- **House rule**: Wild Draw 4 may be played at any time, even if you hold a matching color (no challenge mechanic)
- **House rule**: Draw cards do not stack (a Draw 2 cannot be countered with another Draw 2)
- When a player has one card left, they must say "UNO" with `/uno`
- If a player forgets, the **current player** can call them out with `/uno-calluno` (2-card penalty)
- AI bots say UNO with a 75% probability; the current player can call out a forgetful bot before its next turn
- First player to get rid of all their cards wins!

### Deck Composition

Standard 108-card UNO deck:
- Per color (red, blue, green, yellow): one 0, two each of 1-9, Skip, Reverse, Draw 2 (25 cards × 4 = 100)
- 4 Wild cards
- 4 Wild Draw 4 cards

When the draw deck is exhausted, the discard pile (except the top card) is reshuffled into a new deck. Wild cards return to being colorless when recycled.

## Team Mode

When team mode is enabled (`teams:true` in `/uno-start`):

- Players are assigned to alternating teams (A vs B) based on join order
- **Example with 4 players**: Player 1 → Team A, Player 2 → Team B, Player 3 → Team A, Player 4 → Team B
- Teammates can view each other's hands using `/uno-hand player:@teammate`
- Requires an **even number** of players, **minimum 4**
- The win condition remains **individual**: the first player to run out of cards wins, even in team mode
- Team stats (games played/won in team mode) are tracked separately in `/uno-stats`

## AI Difficulty Levels

| Difficulty | Strategy |
|------------|----------|
| 🟢 **Easy** | Plays the first playable card. Think time: 0.5s. |
| 🟡 **Medium** | Prioritizes special cards (Wild > Wild4 > Draw2 > Skip > Reverse) and high-value cards. Think time: 1.5s. |
| 🔴 **Hard** | Avoids plays that would help the next opponent, makes strategic color choices based on hand composition. Think time: 2.5s. |

All difficulties say UNO with 75% probability when reaching 1 card. Choose difficulty when starting a game or adding bots:

```
/uno-start players:2 bots:2 difficulty:hard
/uno-addbot count:1 difficulty:easy
```

## Project Structure

```
uno-discord-bot/
├── config/
│   └── config.js              # Environment variable loading and validation
├── src/
│   ├── index.js               # Entry point: client setup, AI turn processor, persistence
│   ├── commands/
│   │   ├── help.js            # /help
│   │   ├── ping.js            # /ping
│   │   └── uno/
│   │       ├── addbot.js      # /uno-addbot
│   │       ├── begin.js       # /uno-begin
│   │       ├── calluno.js     # /uno-calluno
│   │       ├── draw.js        # /uno-draw
│   │       ├── hand.js        # /uno-hand
│   │       ├── info.js        # /uno-info
│   │       ├── join.js        # /uno-join
│   │       ├── leave.js       # /uno-leave
│   │       ├── play.js        # /uno-play
│   │       ├── removebot.js   # /uno-removebot
│   │       ├── start.js       # /uno-start
│   │       ├── stats.js       # /uno-stats
│   │       ├── status.js      # /uno-status
│   │       └── uno.js         # /uno
│   ├── events/
│   │   ├── interactionCreate.js  # Command routing + per-user cooldown
│   │   └── ready.js              # Presence + slash command registration
│   └── utils/
│       ├── cardDeck.js        # Deck creation, card matching, draw/reshuffle
│       ├── gameManager.js     # Game state, turn logic, card effects, threads
│       ├── persistence.js     # Save/load game state to JSON
│       ├── stats.js           # Player statistics tracking and persistence
│       └── unoBot.js          # AI strategies (easy/medium/hard)
├── tests/
│   ├── cardDeck.test.js       # Deck composition, card matching, reshuffling
│   ├── gameManager.test.js    # Game setup, turn advancement, card effects
│   ├── playerTakeover.test.js # AI takeover when humans leave
│   ├── turnTimeout.test.js    # Turn timeout enforcement
│   ├── waitingGameCleanup.test.js  # Waiting game cancellation
│   ├── unoBot.test.js         # AI helper functions
│   └── stats.test.js          # Stats recording and persistence
├── data/                      # Persisted game state and stats (gitignored)
├── docker-compose.yml
├── Dockerfile
├── .env.example
└── package.json
```

## Development

### Running Tests

```bash
# Run all tests
npm test

# Run a specific test file
node --test tests/gameManager.test.js
```

### Linting & Formatting

```bash
npm run lint          # ESLint
npm run format        # Prettier (write)
npm run format:check  # Prettier (check)
```

### Architecture Overview

- **Game state** lives in memory in `gameManager` (a `Map` of game ID → game object) and is persisted to JSON every 30 seconds and on shutdown.
- **AI turns** are processed by a 5-second interval in `src/index.js` (`processAITurns`). A re-entrancy guard prevents overlapping passes.
- **Human turn timeouts** are enforced in the same loop via `gameManager.enforceTurnTimeout()`.
- **Commands** are loaded recursively from `src/commands/` and registered both globally and per-guild on startup.
- **Game threads** are created automatically when a game starts. The status message in the thread is updated after every action.
- **Statistics** are recorded inline during game actions (plays, draws, penalties, callouts, wins) and persisted separately from game state.

## Troubleshooting

### Bot doesn't come online

- Verify `DISCORD_TOKEN`, `CLIENT_ID`, and `GUILD_ID` are set correctly in `.env`
- Check the console for error messages — the bot fails fast with a clear message if required config is missing
- Ensure Node.js 18+ or Docker is installed

### Commands not showing up

- Commands register instantly in the server specified by `GUILD_ID`
- Global registration can take up to an hour to propagate
- Ensure the bot has the "Use Slash Commands" permission
- Try re-inviting the bot with the `applications.commands` scope

### Game thread not created

- Ensure the bot has "Create Public Threads" and "Send Messages in Threads" permissions
- The channel must be a text channel (not a forum or category)

### Game state lost after restart

- Check that the `data/` directory is writable
- Verify `PERSISTENCE_FILE` and `STATS_FILE` paths are correct
- In Docker, ensure the volume mount (`./data:/app/data`) is configured

### Tests failing

- Ensure dependencies are installed: `npm install`
- Run tests with `npm test`

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request. Before submitting:

```bash
npm install
npm test           # Run tests
npm run lint       # Run linter
npm run format     # Format code
```

## License

This project is licensed under the **Mozilla Public License Version 2.0** — see the [LICENSE](LICENSE) file for details.

---

**Enjoy playing UNO in Discord!** 🎲🃏

Have questions or need help? Open an issue on [GitHub](https://github.com/panic3564/uno-discord-bot/issues)!
