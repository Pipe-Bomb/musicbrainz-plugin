import type PipeBomb from "@pipe-bomb/plugin-sdk";
import { CoverArtArchiveAttributeSource } from "./attribute-source/cover-art-archive.attribute-source.js";
import { MusicBrainzAttributeSource } from "./attribute-source/musicbrainz.attribute-source.js";
import { ArtistTrackIdentifier } from "./track-identifier/artist.track-identifier.ts.js";
import { RecordingTrackIdentifier } from "./track-identifier/recording.track-identifier.js";
import { ReleaseGroupTrackIdentifier } from "./track-identifier/release-group.track-identifier.js";
import { SpotifyArtistIdentifier } from "./artist-identifier/spotify.artist-identifier.js";
import { DiscogsArtistIdentifier } from "./artist-identifier/discogs.artist-identifier.js";
import { SoundCloudArtistPermalinkIdentifier } from "./artist-identifier/soundcloud-artist-permalink.artist-identifier.js";
import { MusicBrainzExternalUrlSource } from "./musicbrainz.external-url-source.js";
import { MusicBrainzArtistIdArtistIdentifier } from "./artist-identifier/musicbrainz-artist-id.artist-identifier.js";
import { MusicBrainzArtistAlbumIdentifier } from "./album-identifier/artist.album-identifier.js";
import { MusicBrainzConfigManager } from "./musicbrainz.config-manager.js";
import { YoutubeHandleArtistIdentifier } from "./artist-identifier/youtube-handle.artist-identifier.js";
import { YoutubeChannelIdArtistIdentifier } from "./artist-identifier/youtube-channel-id.artist-identifier.js";
import { MusicBrainzCache } from "./musicbrainz.cache.js";
import path from "path";

export default class MusicBrainzPlugin implements PipeBomb.Plugin {
	private ctx!: PipeBomb.PluginApiContext;
	private logger!: PipeBomb.Logger;
	private cache: MusicBrainzCache | null = null;

	enable(apiContext: PipeBomb.PluginApiContext) {
		this.ctx = apiContext;
		this.logger = apiContext.getLogger();

		this.ctx.registerLanguageDirectory("language");
		this.ctx.registerIconDirectory("icons");

		const config = new MusicBrainzConfigManager();
		this.ctx.registerConfigManager(config);

		this.ctx.registerExternalUrlSource(new MusicBrainzExternalUrlSource());

		this.ctx.requestCacheDirectory().then((cacheDir) => {
			const cache = new MusicBrainzCache(
				path.join(cacheDir, "musicbrainz-cache.db"),
				this.logger,
				() => config.getBaseUrl(),
				() => config.getUserAgent(),
			);
			this.cache = cache;

			this.ctx.registerTrackIdentifier(
				new ArtistTrackIdentifier(config, cache),
			);
			this.ctx.registerTrackIdentifier(
				new RecordingTrackIdentifier(config, cache),
			);
			this.ctx.registerTrackIdentifier(
				new ReleaseGroupTrackIdentifier(config, cache),
			);

			this.ctx.registerArtistIdentifier(new SpotifyArtistIdentifier(cache));
			this.ctx.registerArtistIdentifier(new DiscogsArtistIdentifier(cache));
			this.ctx.registerArtistIdentifier(
				new SoundCloudArtistPermalinkIdentifier(cache),
			);
			this.ctx.registerArtistIdentifier(
				new MusicBrainzArtistIdArtistIdentifier(
					() => config.getBaseUrl(),
					() => config.getUserAgent(),
				),
			);
			this.ctx.registerArtistIdentifier(
				new YoutubeHandleArtistIdentifier(cache),
			);
			this.ctx.registerArtistIdentifier(
				new YoutubeChannelIdArtistIdentifier(cache),
			);

			this.ctx.registerAlbumIdentifier(
				new MusicBrainzArtistAlbumIdentifier(cache),
			);

			this.ctx.registerAttributeSource(new MusicBrainzAttributeSource(cache));

			this.ctx.registerAttributeSource(
				new CoverArtArchiveAttributeSource(() => config.getUserAgent()),
			);
		});
	}

	disable() {
		this.cache = null;
	}

	// public getLogger() {
	// 	return this.logger;
	// }

	public getApi() {
		return this.cache;
	}
}
