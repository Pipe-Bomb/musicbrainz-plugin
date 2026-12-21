import {
	ConfigManager,
	ConfigManagerApiContext,
	ConfigNode,
} from "@pipe-bomb/plugin-sdk";
import { MB_BASE_URL } from "./util/musicbrainz.util.js";
import { USER_AGENT } from "./constants.js";

export class MusicBrainzConfigManager implements ConfigManager {
	private api!: ConfigManagerApiContext;

	private acoustIdClientId: string | null = null;
	private ignoredFileTags: string[] = [];
	private baseUrl: string | null = null;
	private userAgent: string | null = null;

	async enable(configManagerApiContext: ConfigManagerApiContext) {
		this.api = configManagerApiContext;

		this.ignoredFileTags =
			(await this.api.getValue("ignored_file_tags", "string", true)) ?? [];
		this.baseUrl = await this.api.getValue("base_url", "string");
		this.userAgent = await this.api.getValue("user_agent", "string");
	}

	async getAcoustIdClientId() {
		if (this.acoustIdClientId === null) {
			this.acoustIdClientId =
				(await this.api.getValue("acoustid_client_id", "string")) ?? "";
		}
		return this.acoustIdClientId;
	}

	isTagIgnored(fileTag: string) {
		return this.ignoredFileTags.includes(fileTag);
	}

	async getConfigOptions(): Promise<ConfigNode> {
		this.baseUrl = await this.api.getValue("base_url", "string");
		this.userAgent = await this.api.getValue("user_agent", "string");

		return {
			type: "section",
			children: [
				{
					type: "text",
					id: "acoustid_client_id",
					name: "AcoustID Client ID",
					placeholder: "XXXXXXXXXX",
					value: (await this.getAcoustIdClientId()) ?? "",
				},
				{
					type: "text",
					id: "ignored_file_tags",
					name: "Ignored file tags",
					placeholder: "musicbrainz_artistid,musicbrainz_releasegroupid",
					value: this.ignoredFileTags.join(","),
				},
				{
					type: "text",
					id: "api_url",
					name: "API base URL (optional)",
					placeholder: MB_BASE_URL,
					value: this.baseUrl ?? "",
				},
				{
					type: "text",
					id: "user_agent",
					name: "User agent (optional)",
					placeholder: USER_AGENT,
					value: this.userAgent ?? "",
				},
			],
		};
	}

	async update(values: Record<string, any>): Promise<ConfigNode> {
		const acoustIdClientId = values["acoustid_client_id"];
		if (
			typeof acoustIdClientId == "string" &&
			acoustIdClientId != this.acoustIdClientId
		) {
			if (acoustIdClientId) {
				await this.api.setValue(
					"acoustid_client_id",
					"string",
					acoustIdClientId,
				);
			} else {
				await this.api.delete("acoustid_client_id");
			}
			this.acoustIdClientId = acoustIdClientId;
		}

		const ignoredTagsString = values["ignored_file_tags"];
		if (
			typeof ignoredTagsString == "string" &&
			this.ignoredFileTags.join(",") != ignoredTagsString
		) {
			const tags = ignoredTagsString
				.split(",")
				.map((tag) => tag.trim())
				.filter(Boolean);
			if (tags.length) {
				this.ignoredFileTags = tags;
				await this.api.setValue("ignored_file_tags", "string", tags);
			} else {
				this.ignoredFileTags = [];
				await this.api.delete("ignored_file_tags");
			}
		}

		const baseUrl = values["base_url"];
		if (baseUrl && typeof baseUrl == "string") {
			if (baseUrl.trim()) {
				await this.api.setValue("base_url", "string", baseUrl.trim());
				this.baseUrl = baseUrl.trim();
			} else {
				await this.api.delete("base_url");
			}
		}

		const userAgent = values["user_agent"];
		if (userAgent && typeof userAgent == "string") {
			if (userAgent.trim()) {
				await this.api.setValue("user_agent", "string", userAgent.trim());
				this.userAgent = userAgent.trim();
			} else {
				await this.api.delete("user_agent");
			}
		}

		return this.getConfigOptions();
	}

	getBaseUrl() {
		return this.baseUrl ?? MB_BASE_URL;
	}

	getUserAgent() {
		return this.userAgent ?? USER_AGENT;
	}
}
