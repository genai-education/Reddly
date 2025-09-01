# Reddit Media Downloader

A powerful tool for downloading media from Reddit posts with an elegant slideshow viewer.

## Features

- Download media from Reddit posts (images, videos, GIFs)
- Elegant slideshow viewer with smooth transitions
- Support for both subreddit and user content
- Random subreddit discovery
- Modern, responsive UI

## Building Upon the Foundation

### 1. Smarter Suggestions & Discovery
- **Contextual Suggestions**: Extracts and suggests subreddits, usernames, post flair, and meaningful keywords from every search—even if no media is downloaded.
- **Comprehensive Fallback List**: Uses an extensive, up-to-date fallback subreddit list for random discovery and suggestions.
- **Auto-Discovery**: Supports auto-discovering content from suggested subreddits and users.

### 2. Enhanced Media Processing
- **Parallel Downloads**: Processes multiple media downloads in parallel for speed.
- **Duplicate Detection**: Avoids re-downloading the same media.
- **Content Filtering**: (Planned) Add NSFW detection and filtering.
- **Media Conversion**: (Planned) Support for converting media formats (e.g., GIF to MP4).

### 3. Advanced Slideshow & Viewing
- **Slideshow Modal**: View downloaded media in a modern, themed slideshow with keyboard and touch navigation.
- **Theme Support**: Switch between dark, light, and retro themes.
- **Auto-Advance**: Slideshow can auto-advance with customizable timing.
- **Videos-Only Filter**: Instantly filter slideshow to show only videos.

### 4. UI/UX Enhancements
- **Responsive Design**: Fully mobile-friendly and touch-optimized.
- **Accessibility**: Improved keyboard navigation and ARIA support.
- **Loading Animations**: (Planned) Add creative loading and progress animations.
- **Custom Themes**: (Planned) Allow user theme customization.

### 5. Media Management
- **Download List**: See all downloaded items with status and quick actions.
- **Manual Download**: Retry or manually download failed items.
- **Suggestions Panel**: Quickly search again using recent subreddits, users, or tags.

### 6. Technical Improvements
- **Robust Error Handling**: Gracefully handles API failures and CORS issues.
- **Local Storage**: Persists suggestions and settings between sessions.
- **Performance Optimizations**: (Ongoing) Lazy loading, caching, and efficient DOM updates.

### 7. Social & Community Features (Planned)
- **Sharing**: Add social media sharing for media and collections.
- **Collections**: Allow users to create, save, and share media collections.
- **User Profiles**: (Planned) Save and manage user-specific collections and preferences.

### 8. Integration Possibilities (Planned)
- **Cloud Storage**: Integrate with Google Drive, Dropbox, etc.
- **API Expansion**: Add support for more social/media platforms.
- **AI Services**: Integrate with AI for content enhancement and smart tagging.

### 9. Security & Privacy (Planned)
- **Encryption**: Add encryption for stored media and user data.
- **Privacy Controls**: Granular privacy and sharing settings.

### 10. Mobile Features (Planned)
- **Native App**: Create native mobile applications.
- **Push Notifications**: Notify users on download completion.
- **Camera Integration**: Save media directly to device camera roll.

## Getting Started

1. Clone the repository
2. Open `index.html` in your browser
3. Enter a subreddit name or username
4. Click "Start Download"
5. Use the slideshow button to view downloaded media

## Contributing

We welcome contributions! Here are some ways you can help:

1. Implement any of the features listed above
2. Improve existing features
3. Add new features
4. Fix bugs
5. Improve documentation
6. Add tests
7. Optimize performance

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- Reddit API for providing access to content
- All contributors who have helped improve this project
- The open-source community for inspiration and tools

## Future Roadmap

1. Implement AI-powered content analysis
2. Add cloud storage integration
3. Create mobile applications
4. Add advanced media processing features
5. Implement social sharing capabilities
6. Add user profiles and collections
7. Create a plugin system for extensibility
8. Add support for more media platforms
9. Implement advanced security features
10. Create a community platform for sharing collections

## QuickStart with Docker 

The simplest way to run this tool is from Docker due to the number of overlapping dependencies.

1. Install Docker from this link - https://docs.docker.com/engine/install/  (make sure virtualization is enabled in your BIOS)
2. Pull the image from Docker Hub with
```
docker pull monkeymaster64/reddit-media-downloader:latest
```
3. To run the tool, from the shell (CMD for Windows, bash for Linux/MAC) run the following commmand
```
docker run -v "[Path to folder to store output]:/usr/src/app/Reddit-User-Media-Downloader-Public/output" monkeymaster64/reddit-media-downloader --user [Reddit username] --limit [maximum number of posts to download from user]
```

An example is

```
docker run -v "C:\Users\User\Downloadsr:/usr/src/app/Reddit-User-Media-Downloader-Public/output" monkeymaster64/reddit-media-downloader --user monkeymaster64 --limit 10
```

## Usage from Command Prompt

If you choose to run the tool natively, here is how you'd run it from Python in your shell

```--limit``` tag is optional
```
python3 reddit-media-downloader.py --user [case-sensitive username] --limit [maximum number of posts to download from user]
```
## Requirements
- Python 3.8
- Microsoft Visual Studio Build Tools (C++ Build Tools) <--- **only required if you're on Windows**

### Python libraries
- youtube_dl 
- imagededup
- OpenCV2
- Cython
- Requests

### How to Install Python Requirements

```
pip install -r requirements.txt
```

### How to Install Visual C++ Build Tools

1. Download the executable from this link - https://visualstudio.microsoft.com/visual-cpp-build-tools/
2. Select the "C++ Build Tools" workload under "Desktop and Mobile"
3. When it's finished downloading and installing, restart your PC

![C++ Build Tools Instructions](https://user-images.githubusercontent.com/16315128/119354163-5cd54200-bc69-11eb-885c-4c3b9ab6cac0.png)

