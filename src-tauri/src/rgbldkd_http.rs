use crate::{context_store::NodeContext, error::CommandError, ldk_types};
use reqwest::Url;
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::{path::Path};

mod serde_u64_decimal_string {
	use serde::de::Error;
	use serde::{Deserialize, Deserializer, Serializer};

	pub fn serialize<S>(v: &u64, s: S) -> Result<S::Ok, S::Error>
	where
		S: Serializer,
	{
		s.serialize_str(&v.to_string())
	}

	pub fn deserialize<'de, D>(d: D) -> Result<u64, D::Error>
	where
		D: Deserializer<'de>,
	{
		let s = String::deserialize(d)?;
		s.parse::<u64>().map_err(D::Error::custom)
	}
}

mod serde_opt_u64_decimal_string {
	use serde::de::Error;
	use serde::{Deserialize, Deserializer, Serializer};

	pub fn serialize<S>(v: &Option<u64>, s: S) -> Result<S::Ok, S::Error>
	where
		S: Serializer,
	{
		match v {
			Some(n) => s.serialize_some(&n.to_string()),
			None => s.serialize_none(),
		}
	}

	pub fn deserialize<'de, D>(d: D) -> Result<Option<u64>, D::Error>
	where
		D: Deserializer<'de>,
	{
		let opt = Option::<String>::deserialize(d)?;
		match opt {
			Some(s) => Ok(Some(s.parse::<u64>().map_err(D::Error::custom)?)),
			None => Ok(None),
		}
	}
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbOnchainTransferConsignment {
    pub archive_base64: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbIssuersImportResponse {
	pub ok: bool,
	pub issuer_name: String,
	#[serde(default)]
	pub checks: Vec<HealthCheckDto>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbIssuersResponse {
	pub issuers: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbOnchainInvoiceCreateRequest {
	pub contract_id: String,
	#[serde(with = "serde_u64_decimal_string")]
	pub amount: u64,
	#[serde(default, with = "serde_opt_u64_decimal_string")]
	pub expiry_secs: Option<u64>,
	#[serde(default)]
	pub use_witness_utxo: bool,
	#[serde(default, with = "serde_opt_u64_decimal_string")]
	pub nonce: Option<u64>,
	/// Outpoint used for blinding when `use_witness_utxo=false`.
	///
	/// If omitted and `use_witness_utxo=false`, the node will auto-select a wallet UTXO.
	#[serde(default)]
	pub blinding_utxo: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbOnchainInvoiceResponse {
	pub invoice: String,
	/// Outpoint actually used for blinding when creating a blinded invoice (`use_witness_utxo=false`).
	#[serde(default)]
	pub blinding_utxo_used: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbOnchainSendRequest {
	pub invoice: String,
	#[serde(default, with = "serde_opt_u64_decimal_string")]
	pub sats_for_fee_and_outputs: Option<u64>,
	pub fee_rate_sats_per_vb: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbOnchainSendResponse {
	pub txid: String,
	pub consignment_key: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbOnchainReceiveResponse {
	pub contract_id: String,
	#[serde(with = "serde_u64_decimal_string")]
	pub amount: u64,
}


#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbUtxosSummaryResponse {
    pub utxos: Vec<RgbUtxoSummaryDto>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbUtxoSummaryDto {
    /// Outpoint formatted as `txid:vout`.
    pub outpoint: String,
    /// BTC value of the output (sats), if available from the configured chain source.
    #[serde(default, with = "serde_opt_u64_decimal_string")]
    pub value_sats: Option<u64>,
    /// Confirmation block height, if known (confirmed only).
    #[serde(default)]
    pub confirmed_height: Option<u32>,
    /// Whether this outpoint is currently reserved by the node.
    pub reserved: bool,
    /// Reservation expiry (unix seconds), if reserved.
    #[serde(default, with = "serde_opt_u64_decimal_string")]
    pub reserved_until_unix_secs: Option<u64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HealthCheckDto {
	pub name: String,
	pub ok: bool,
	pub detail: Option<String>,
	pub hint: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OkResponse {
	pub ok: bool,
	pub checks: Option<Vec<HealthCheckDto>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VersionResponse {
	pub api_version: String,
	pub api_crate_version: String,
	pub core_crate_version: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NodeIdResponse {
	pub node_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ListeningAddressesResponse {
	pub addresses: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PeerDetailsDto {
	pub node_id: String,
	pub address: String,
	pub is_persisted: bool,
	pub is_connected: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PeerConnectRequest {
	pub node_id: String,
	pub address: String,
	#[serde(default)]
	pub persist: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PeerDisconnectRequest {
	pub node_id: String,
}


/// Wallet and channel balance overview (BTC + RGB).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BalancesDto {
	pub btc: BtcBalancesDto,
	pub rgb: RgbBalancesDto,
}

/// Bitcoin (BTC) balance overview.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BtcBalancesDto {
	/// Total confirmed on-chain balance in satoshis.
	#[serde(with = "serde_u64_decimal_string")]
	pub onchain_total_sats: u64,
	/// Spendable on-chain balance in satoshis.
	#[serde(with = "serde_u64_decimal_string")]
	pub onchain_spendable_sats: u64,
	/// Sum of sats reserved for anchor channels.
	#[serde(with = "serde_u64_decimal_string")]
	pub anchor_channels_reserve_sats: u64,
	/// Total claimable Lightning balance in satoshis.
	#[serde(with = "serde_u64_decimal_string")]
	pub lightning_total_sats: u64,
}

/// RGB balance overview, split by asset location.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbBalancesDto {
	/// L1 (on-chain) RGB balances by contract.
	pub l1: Vec<RgbL1BalanceDto>,
	/// L2 (Lightning channel) RGB balances by channel.
	pub l2: Vec<RgbL2BalanceDto>,
}

/// L1 RGB balance for a single contract.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbL1BalanceDto {
	/// Contract ID (string like `contract:...`).
	pub contract_id: String,
	/// Confirmed on-chain balance.
	#[serde(with = "serde_u64_decimal_string")]
	pub mined: u64,
	/// Unconfirmed (tentative) on-chain balance.
	#[serde(with = "serde_u64_decimal_string")]
	pub tentative: u64,
	/// Off-chain balance tracked by the RGB wallet.
	#[serde(with = "serde_u64_decimal_string")]
	pub offchain: u64,
	/// Archived balance (historical, not spendable).
	#[serde(with = "serde_u64_decimal_string")]
	pub archived: u64,
	/// Total of mined + tentative + offchain.
	#[serde(with = "serde_u64_decimal_string")]
	pub total: u64,
}

/// L2 RGB balance for a single channel.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbL2BalanceDto {
	/// Channel id (32-byte hex).
	pub channel_id: String,
	/// Contract ID (string like `contract:...`).
	pub contract_id: String,
	/// Local (our) RGB balance in this channel.
	#[serde(with = "serde_u64_decimal_string")]
	pub local_amount: u64,
	/// Remote (counterparty) RGB balance in this channel.
	#[serde(with = "serde_u64_decimal_string")]
	pub remote_amount: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WalletNewAddressResponse {
	pub address: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbContractsIssueRequest {
	pub issuer_name: String,
	pub contract_name: String,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub ticker: Option<String>,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub precision: Option<u8>,
	pub issued_supply: String,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub utxo: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbContractsIssueResponse {
	pub ok: bool,
	pub contract_id: String,
	pub issued_supply: String,
	pub checks: Option<Vec<HealthCheckDto>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbContractDto {
	pub contract_id: String,
	pub name: Option<String>,
	pub ticker: Option<String>,
	pub precision: Option<u8>,
	pub issued_supply: Option<String>,
	pub details: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbContractsResponse {
	pub contracts: Vec<RgbContractDto>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbContractsExportRequest {
	pub contract_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbContractsExportResponse {
	pub ok: bool,
	pub contract_id: String,
	pub consignment_key: String,
	pub checks: Option<Vec<HealthCheckDto>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbContractsImportResponse {
	pub ok: bool,
	pub contract_id: String,
	pub consignment_key: String,
	pub checks: Option<Vec<HealthCheckDto>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbContractsExportBundle {
	pub contract_id: String,
	pub consignment_key: String,
	pub archive_base64: String,
	pub format: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TransferConsignment {
	pub archive_base64: String,
	pub format: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbContractBalanceDto {
	pub mined: String,
	pub tentative: String,
	pub offchain: String,
	pub archived: String,
	pub total: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbContractBalanceResponse {
	pub contract_id: String,
	pub balance: RgbContractBalanceDto,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbLnInvoiceCreateRequest {
	pub contract_id: String,
	pub asset_amount: String,
	pub description: String,
	pub expiry_secs: u32,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub btc_carrier_amount_msat: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbLnInvoiceResponse {
	pub invoice: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbLnPayRequest {
	pub invoice: String,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub contract_id: Option<String>,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub asset_amount: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbChannelBalanceDto {
	pub contract_id: String,
	pub local_amount: String,
	pub remote_amount: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChannelDetailsExtendedDto {
	pub channel_id: String,
	pub user_channel_id: String,
	pub counterparty_node_id: String,
	pub channel_point: Option<String>,
	pub channel_value_sats: String,
	pub outbound_capacity_msat: String,
	pub inbound_capacity_msat: String,
	pub local_balance_msat: Option<String>,
	pub remote_balance_msat: Option<String>,
	pub local_unspendable_punishment_reserve_sats: Option<String>,
	pub remote_unspendable_punishment_reserve_sats: String,
	pub is_channel_ready: bool,
	pub is_usable: bool,
	pub is_announced: bool,
	pub rgb_balance: Option<RgbChannelBalanceDto>,
	pub short_channel_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OpenChannelRequest {
	pub node_id: String,
	pub address: String,
	pub channel_amount_sats: String,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub push_to_counterparty_msat: Option<String>,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub announce: Option<bool>,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub rgb: Option<serde_json::Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OpenChannelResponse {
	pub user_channel_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bolt11ReceiveRequest {
	pub amount_msat: String,
	pub description: String,
	pub expiry_secs: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bolt11ReceiveVarRequest {
	pub description: String,
	pub expiry_secs: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bolt11ReceiveResponse {
	pub invoice: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bolt11SendRequest {
	pub invoice: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bolt11SendUsingAmountRequest {
	pub invoice: String,
	pub amount_msat: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SendResponse {
	pub payment_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bolt11PayRequest {
	pub invoice: String,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub amount_msat: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bolt11DecodeRequest {
	pub invoice: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bolt11PayResponse {
	pub payment_id: String,
	pub preimage: String,
	pub amount_sats: String,
	pub destination: String,
	pub fee_paid_msat: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bolt12OfferReceiveRequest {
	pub amount_msat: String,
	pub description: String,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub expiry_secs: Option<u32>,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub quantity: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bolt12OfferReceiveVarRequest {
	pub description: String,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub expiry_secs: Option<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bolt12OfferResponse {
	pub offer: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bolt12OfferDecodeRequest {
	pub offer: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bolt12OfferDecodeResponse {
	pub offer_id: String,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub signing_pubkey: Option<String>,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub description: Option<String>,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub issuer: Option<String>,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub amount_msat: Option<String>,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub absolute_expiry_unix_secs: Option<String>,
	pub chain_hashes: Vec<String>,
	pub paths_count: u32,
	pub expects_quantity: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bolt12OfferSendRequest {
	pub offer: String,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub amount_msat: Option<String>,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub quantity: Option<String>,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub payer_note: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bolt12RefundInitiateRequest {
	pub amount_msat: String,
	pub expiry_secs: u32,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub quantity: Option<String>,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub payer_note: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bolt12RefundInitiateResponse {
	pub refund: String,
	pub payment_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bolt12RefundDecodeRequest {
	pub refund: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bolt12RefundDecodeResponse {
	pub description: String,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub issuer: Option<String>,
	pub amount_msat: String,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub absolute_expiry_unix_secs: Option<String>,
	pub chain_hash: String,
	pub payer_signing_pubkey: String,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub payer_note: Option<String>,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub quantity: Option<String>,
	pub paths_count: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bolt12RefundRequestPaymentRequest {
	pub refund: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bolt12RefundRequestPaymentResponse {
	pub invoice: String,
	pub invoice_hex: String,
	pub payment_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PaymentDetailsDto {
	pub id: String,
	pub direction: String,
	pub status: String,
	pub amount_msat: Option<String>,
	pub kind: String,
	pub fee_paid_msat: Option<String>,
	#[serde(default)]
	pub kind_details: Option<serde_json::Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbOnchainPaymentsResponse {
	pub payments: Vec<RgbOnchainPaymentDto>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbOnchainPaymentDto {
	pub id: String,
	/// One of: invoice_created | onchain_sent | onchain_received
	pub kind: String,
	/// One of: pending | succeeded | failed | expired
	pub status: String,
	#[serde(with = "serde_u64_decimal_string")]
	pub created_at_unix_secs: u64,
	#[serde(with = "serde_u64_decimal_string")]
	pub latest_update_timestamp: u64,
	#[serde(default, with = "serde_opt_u64_decimal_string")]
	pub expires_at_unix_secs: Option<u64>,

	// Common payload fields (vary by kind)
	#[serde(default)]
	pub invoice: Option<String>,
	#[serde(default)]
	pub contract_id: Option<String>,
	#[serde(default, with = "serde_opt_u64_decimal_string")]
	pub amount: Option<u64>,
	#[serde(default)]
	pub txid: Option<String>,
	#[serde(default)]
	pub consignment_key: Option<String>,
	#[serde(default)]
	pub consignment_download_path: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PaymentWaitRequest {
	#[serde(skip_serializing_if = "Option::is_none")]
	pub timeout_secs: Option<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PaymentWaitResponse {
	pub ok: bool,
	pub payment: PaymentDetailsDto,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub checks: Option<Vec<HealthCheckDto>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CloseChannelRequest {
	pub user_channel_id: String,
	pub counterparty_node_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StatusDto {
	pub is_running: bool,
	pub is_listening: bool,
	pub best_block_height: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LockedStatusDto {
	pub locked: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(untagged)]
pub enum MainStatusResponse {
	Unlocked(StatusDto),
	Locked(LockedStatusDto),
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ControlStatusDto {
	pub locked: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OutPointDto {
	pub txid: String,
	pub vout: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", content = "data")]
pub enum EventDto {
	PaymentSuccessful {
		payment_id: Option<String>,
		fee_paid_msat: Option<String>,
	},
	PaymentFailed {
		payment_id: Option<String>,
	},
	PaymentReceived {
		payment_id: Option<String>,
		amount_msat: String,
	},
	ChannelPending {
		funding_txo: OutPointDto,
	},
	ChannelReady {
		user_channel_id: String,
	},
	ChannelClosed {
		channel_id: String,
		user_channel_id: String,
		counterparty_node_id: Option<String>,
		reason: Option<String>,
	},
	Other {
		kind: String,
	},
	NodeHttp {
		action: String,
		phase: String,
		#[serde(skip_serializing_if = "Option::is_none")]
		duration_ms: Option<u64>,
		#[serde(skip_serializing_if = "Option::is_none")]
		request: Option<serde_json::Value>,
		#[serde(skip_serializing_if = "Option::is_none")]
		response: Option<serde_json::Value>,
		#[serde(skip_serializing_if = "Option::is_none")]
		error: Option<serde_json::Value>,
	},
}



#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbSignMessageRequest {
	pub message: String,
	pub algorithm: String, // bitcoin_signed_message | ecdsa
	#[serde(default)]
	pub compact: Option<bool>,
	#[serde(default)]
  pub encoding: Option<String>, // base64 | hex
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RgbSignMessageResponse {
	pub message: String,
	pub algorithm: String,
	pub signature: String,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub encoding: Option<String>,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub compact: Option<bool>,
	pub pubkey: String,
	pub derivation_path: String,
	#[serde(skip_serializing_if = "Option::is_none")]
	pub digest_hex: Option<String>,
}


fn parse_base_url(url: &str) -> Result<Url, CommandError> {
	let mut s = url.trim().to_string();
	if !s.ends_with('/') {
		s.push('/');
	}
	Url::parse(&s).map_err(|_| CommandError::InvalidBaseUrl { url: url.to_string() })
}

fn read_token_file(path: &Path) -> Result<String, CommandError> {
	let raw = std::fs::read_to_string(path).map_err(|_| CommandError::TokenFileReadFailed {
		path: path.to_path_buf(),
	})?;
	let token = raw.trim().to_string();
	if token.is_empty() {
		return Err(CommandError::TokenFileReadFailed {
			path: path.to_path_buf(),
		});
	}
	Ok(token)
}


pub async fn classify_non_success(
	service: &'static str,
	resp: reqwest::Response,
) -> Result<CommandError, CommandError> {
	let status = resp.status().as_u16();
	let body = resp.text().await.unwrap_or_default();

	let e = match status {
		400 => CommandError::BadRequest {
			service,
			message: Some("BadRequest".to_string()),
			hint: Some(body),
		},
		408 => CommandError::RequestTimeout {
			service,
			message: Some("RequestTimeout".to_string()),
			hint: Some(body),
		},
		401 => CommandError::Unauthorized {
			service,
			message: Some("Unauthorized".to_string()),
			hint: Some(body),
		},
		403 => CommandError::Forbidden {
			service,
			message: Some("Forbidden".to_string()),
			hint: Some(body),
		},
		503 => CommandError::ServiceUnavailable {
			service,
			message: Some("ServiceUnavailable".to_string()),
			hint: Some(body),
		},
		423 => CommandError::NodeLocked,
		_ => CommandError::UnexpectedHttpStatus { service, status, hint: Some(body) },
	};
	Ok(e)
}

fn main_url(ctx: &NodeContext, path: &str) -> Result<Url, CommandError> {
	let base = parse_base_url(&ctx.main_api_base_url)?;
	base.join(path).map_err(|_| CommandError::InvalidBaseUrl {
		url: ctx.main_api_base_url.clone(),
	})
}

fn with_optional_main_bearer(
	ctx: &NodeContext,
	req: reqwest::RequestBuilder,
) -> Result<reqwest::RequestBuilder, CommandError> {
	if let Some(path) = ctx.main_api_token_file_path.as_deref() {
		let token = read_token_file(Path::new(path))?;
		Ok(req.bearer_auth(token))
	} else {
		Ok(req)
	}
}

async fn send_checked(
	service: &'static str,
	req: reqwest::RequestBuilder,
) -> Result<reqwest::Response, CommandError> {
	let resp = req.send().await.map_err(|_| CommandError::HttpRequestFailed)?;
	if !resp.status().is_success() {
		return Err(classify_non_success(service, resp).await?);
	}
	Ok(resp)
}

async fn main_get_json<T>(
	client: &reqwest::Client,
	ctx: &NodeContext,
	path: &str,
) -> Result<T, CommandError>
where
	T: DeserializeOwned,
{
	let url = main_url(ctx, path)?;
	let req = with_optional_main_bearer(ctx, client.get(url))?;
	let resp = send_checked("main", req).await?;
	resp.json::<T>()
		.await
		.map_err(|_| CommandError::HttpRequestFailed)
}

async fn main_post_json<B, T>(
	client: &reqwest::Client,
	ctx: &NodeContext,
	path: &str,
	body: &B,
) -> Result<T, CommandError>
where
	B: Serialize + ?Sized,
	T: DeserializeOwned,
{
	let url = main_url(ctx, path)?;
	let req = with_optional_main_bearer(ctx, client.post(url).json(body))?;
	let resp = send_checked("main", req).await?;
	resp.json::<T>()
		.await
		.map_err(|_| CommandError::HttpRequestFailed)
}

async fn main_put_json<B, T>(
	client: &reqwest::Client,
	ctx: &NodeContext,
	path: &str,
	body: &B,
) -> Result<T, CommandError>
where
	B: Serialize + ?Sized,
	T: DeserializeOwned,
{
	let url = main_url(ctx, path)?;
	let req = with_optional_main_bearer(ctx, client.put(url).json(body))?;
	let resp = send_checked("main", req).await?;
	resp.json::<T>()
		.await
		.map_err(|_| CommandError::HttpRequestFailed)
}

async fn main_post_bytes_json<T>(
	client: &reqwest::Client,
	ctx: &NodeContext,
	path: &str,
	archive: &[u8],
) -> Result<T, CommandError>
where
	T: DeserializeOwned,
{
	let url = main_url(ctx, path)?;
	let req = with_optional_main_bearer(
		ctx,
		client
			.post(url)
			.header("Content-Type", "application/octet-stream")
			.body(archive.to_vec()),
	)?;
	let resp = send_checked("main", req).await?;
	resp.json::<T>()
		.await
		.map_err(|_| CommandError::HttpRequestFailed)
}

async fn main_get_bytes(
	client: &reqwest::Client,
	ctx: &NodeContext,
	path: &str,
) -> Result<Vec<u8>, CommandError> {
	let url = main_url(ctx, path)?;
	let req = with_optional_main_bearer(ctx, client.get(url))?;
	let resp = send_checked("main", req).await?;
	let bytes = resp.bytes().await.map_err(|_| CommandError::HttpRequestFailed)?;
	Ok(bytes.to_vec())
}

async fn main_post_json_raw(
	client: &reqwest::Client,
	ctx: &NodeContext,
	path: &str,
	body: &Value,
) -> Result<Value, CommandError> {
	main_post_json(client, ctx, path, body).await
}

async fn main_delete_json<T>(
	client: &reqwest::Client,
	ctx: &NodeContext,
	path: &str,
) -> Result<T, CommandError>
where
	T: DeserializeOwned,
{
	let url = main_url(ctx, path)?;
	let req = with_optional_main_bearer(ctx, client.delete(url))?;
	let resp = send_checked("main", req).await?;
	resp.json::<T>()
		.await
		.map_err(|_| CommandError::HttpRequestFailed)
}

pub async fn main_status(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<MainStatusResponse, CommandError> {
	main_get_json(client, ctx, "api/v1/status").await
}

pub async fn main_version(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<VersionResponse, CommandError> {
	main_get_json(client, ctx, "api/v1/version").await
}

pub async fn main_node_id(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<NodeIdResponse, CommandError> {
	main_get_json(client, ctx, "api/v1/node_id").await
}

pub async fn main_listening_addresses(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<ListeningAddressesResponse, CommandError> {
	main_get_json(client, ctx, "api/v1/listening_addresses").await
}

pub async fn main_peers(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<Vec<PeerDetailsDto>, CommandError> {
	main_get_json(client, ctx, "api/v1/peers").await
}

pub async fn main_peers_connect(
	client: &reqwest::Client,
	ctx: &NodeContext,
	body: PeerConnectRequest,
) -> Result<OkResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/peers/connect", &body).await
}

pub async fn main_peers_disconnect(
	client: &reqwest::Client,
	ctx: &NodeContext,
	body: PeerDisconnectRequest,
) -> Result<OkResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/peers/disconnect", &body).await
}

pub async fn main_balances(client: &reqwest::Client, ctx: &NodeContext) -> Result<BalancesDto, CommandError> {
	main_get_json(client, ctx, "api/v1/balances").await
}

pub async fn wallet_address_new(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<WalletNewAddressResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/wallet/address/new", &serde_json::json!({})).await
}

pub async fn wallet_sync(client: &reqwest::Client, ctx: &NodeContext) -> Result<OkResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/wallet/sync", &serde_json::json!({})).await
}

pub async fn rgb_sync(client: &reqwest::Client, ctx: &NodeContext) -> Result<OkResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/rgb/sync", &serde_json::json!({})).await
}

pub async fn rgb_contracts(client: &reqwest::Client, ctx: &NodeContext) -> Result<RgbContractsResponse, CommandError> {
	main_get_json(client, ctx, "api/v1/rgb/contracts").await
}

pub async fn rgb_contract_issue(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: RgbContractsIssueRequest,
) -> Result<RgbContractsIssueResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/rgb/contracts/issue", &req_body).await
}

pub async fn rgb_contract_export(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: RgbContractsExportRequest,
) -> Result<RgbContractsExportResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/rgb/contracts/export", &req_body).await
}

pub async fn rgb_consignment_download(
	client: &reqwest::Client,
	ctx: &NodeContext,
	consignment_key: &str,
	format: &str,
) -> Result<Vec<u8>, CommandError> {
	main_get_bytes(
		client,
		ctx,
		&format!("api/v1/rgb/consignments/{consignment_key}?format={format}"),
	)
	.await
}

pub async fn rgb_contract_import(
	client: &reqwest::Client,
	ctx: &NodeContext,
	contract_id: &str,
	format: &str,
	archive: &[u8],
) -> Result<RgbContractsImportResponse, CommandError> {
	main_post_bytes_json(
		client,
		ctx,
		&format!("api/v1/rgb/contracts/import?contract_id={contract_id}&format={format}"),
		archive,
	)
	.await
}

pub async fn rgb_contract_balance(
	client: &reqwest::Client,
	ctx: &NodeContext,
	contract_id: &str,
) -> Result<RgbContractBalanceResponse, CommandError> {
	main_get_json(client, ctx, &format!("api/v1/rgb/contract/{contract_id}/balance")).await
}

pub async fn rgb_ln_invoice_create(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: RgbLnInvoiceCreateRequest,
) -> Result<Value, CommandError> {
	main_post_json(client, ctx, "api/v1/rgb/ln/invoice/create", &req_body).await
}

pub async fn rgb_ln_pay(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: RgbLnPayRequest,
) -> Result<SendResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/rgb/ln/pay", &req_body).await
}

pub async fn main_channels(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, "api/v1/channels").await
}

pub async fn main_channels_closing(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, "api/v1/channels/closing").await
}

pub async fn channel_open(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: OpenChannelRequest,
) -> Result<OpenChannelResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/channel/open", &req_body).await
}

pub async fn bolt11_receive(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: Bolt11ReceiveRequest,
) -> Result<Bolt11ReceiveResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/bolt11/receive", &req_body).await
}

pub async fn bolt11_receive_var(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: Bolt11ReceiveVarRequest,
) -> Result<Bolt11ReceiveResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/bolt11/receive_var", &req_body).await
}

pub async fn bolt11_decode(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: Bolt11DecodeRequest,
) -> Result<Value, CommandError> {
	main_post_json(client, ctx, "api/v1/bolt11/decode", &req_body).await
}

pub async fn bolt11_send(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: Bolt11SendRequest,
) -> Result<SendResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/bolt11/send", &req_body).await
}

pub async fn bolt11_send_using_amount(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: Bolt11SendUsingAmountRequest,
) -> Result<SendResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/bolt11/send_using_amount", &req_body).await
}

pub async fn bolt11_pay(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: Bolt11PayRequest,
) -> Result<Bolt11PayResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/bolt11/pay", &req_body).await
}

pub async fn bolt12_offer_receive(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: Bolt12OfferReceiveRequest,
) -> Result<Bolt12OfferResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/bolt12/offer/receive", &req_body).await
}

pub async fn bolt12_offer_receive_var(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: Bolt12OfferReceiveVarRequest,
) -> Result<Value, CommandError> {
	main_post_json(client, ctx, "api/v1/bolt12/offer/receive_var", &req_body).await
}

pub async fn bolt12_offer_decode(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: Bolt12OfferDecodeRequest,
) -> Result<Bolt12OfferDecodeResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/bolt12/offer/decode", &req_body).await
}

pub async fn bolt12_offer_send(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: Bolt12OfferSendRequest,
) -> Result<SendResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/bolt12/offer/send", &req_body).await
}

pub async fn bolt12_refund_initiate(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: Bolt12RefundInitiateRequest,
) -> Result<Bolt12RefundInitiateResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/bolt12/refund/initiate", &req_body).await
}

pub async fn bolt12_refund_decode(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: Bolt12RefundDecodeRequest,
) -> Result<Bolt12RefundDecodeResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/bolt12/refund/decode", &req_body).await
}

pub async fn bolt12_refund_request_payment(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: Bolt12RefundRequestPaymentRequest,
) -> Result<Bolt12RefundRequestPaymentResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/bolt12/refund/request_payment", &req_body).await
}

pub async fn channel_close(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: CloseChannelRequest,
) -> Result<OkResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/channel/close", &req_body).await
}

pub async fn channel_force_close(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: CloseChannelRequest,
) -> Result<OkResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/channel/force_close", &req_body).await
}

pub async fn payments_list(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<Vec<PaymentDetailsDto>, CommandError> {
	main_get_json(client, ctx, "api/v1/payments").await
}

pub async fn payment_get(
	client: &reqwest::Client,
	ctx: &NodeContext,
	payment_id: &str,
) -> Result<PaymentDetailsDto, CommandError> {
	main_get_json(client, ctx, &format!("api/v1/payment/{payment_id}")).await
}

pub async fn payment_wait(
	client: &reqwest::Client,
	ctx: &NodeContext,
	payment_id: &str,
	req_body: PaymentWaitRequest,
) -> Result<PaymentWaitResponse, CommandError> {
	main_post_json(
		client,
		ctx,
		&format!("api/v1/payment/{payment_id}/wait"),
		&req_body,
	)
	.await
}

pub async fn payment_abandon(
	client: &reqwest::Client,
	ctx: &NodeContext,
	payment_id: &str,
) -> Result<OkResponse, CommandError> {
	main_post_json(
		client,
		ctx,
		&format!("api/v1/payment/{payment_id}/abandon"),
		&serde_json::json!({}),
	)
	.await
}

pub async fn events_wait_next(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<EventDto, CommandError> {
	main_post_json(client, ctx, "api/v1/events/wait_next", &serde_json::json!({})).await
}

pub async fn events_handled(client: &reqwest::Client, ctx: &NodeContext) -> Result<(), CommandError> {
	let url = main_url(ctx, "api/v1/events/handled")?;
	let req = with_optional_main_bearer(ctx, client.post(url).json(&serde_json::json!({})))?;
	let _ = send_checked("main", req).await?;
	Ok(())
}

pub async fn main_healthz(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<OkResponse, CommandError> {
	main_get_json(client, ctx, "api/v1/healthz").await
}

pub async fn main_readyz(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<OkResponse, CommandError> {
	let base = parse_base_url(&ctx.main_api_base_url)?;
	let url = base.join("api/v1/readyz").map_err(|_| {
		CommandError::InvalidBaseUrl {
			url: ctx.main_api_base_url.clone(),
		}
	})?;

	let mut req = client.get(url);
	if let Some(path) = ctx.main_api_token_file_path.as_deref() {
		let token = read_token_file(Path::new(path))?;
		req = req.bearer_auth(token);
	}

	let resp = req.send().await.map_err(|_| CommandError::HttpRequestFailed)?;
	let status = resp.status().as_u16();
	match status {
		200 | 503 => resp
			.json::<OkResponse>()
			.await
			.map_err(|_| CommandError::HttpRequestFailed),
		_ => Err(classify_non_success("main", resp).await?),
	}
}

fn control_base(ctx: &NodeContext) -> Result<Url, CommandError> {
	let Some(base) = ctx.control_api_base_url.as_deref() else {
		return Err(CommandError::ControlApiNotConfigured);
	};
	parse_base_url(base)
}

fn control_bearer(ctx: &NodeContext) -> Result<String, CommandError> {
	let Some(path) = ctx.control_api_token_file_path.as_deref() else {
		return Err(CommandError::TokenFileNotConfigured);
	};
	read_token_file(Path::new(path))
}

pub async fn control_status(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<ControlStatusDto, CommandError> {
	let base = control_base(ctx)?;
	let url = base
		.join("control/status")
		.map_err(|_| CommandError::InvalidBaseUrl {
			url: ctx
				.control_api_base_url
				.clone()
				.unwrap_or_else(|| "<missing>".to_string()),
		})?;

	let token = control_bearer(ctx)?;
	let resp = client
		.get(url)
		.bearer_auth(token)
		.send()
		.await
		.map_err(|_| CommandError::HttpRequestFailed)?;

	if !resp.status().is_success() {
		return Err(classify_non_success("control", resp).await?);
	}

	resp.json::<ControlStatusDto>()
		.await
		.map_err(|_| CommandError::HttpRequestFailed)
}

pub async fn control_unlock(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<ControlStatusDto, CommandError> {
	let base = control_base(ctx)?;
	let url = base
		.join("control/unlock")
		.map_err(|_| CommandError::InvalidBaseUrl {
			url: ctx
				.control_api_base_url
				.clone()
				.unwrap_or_else(|| "<missing>".to_string()),
	})?;
	let token = control_bearer(ctx)?;

	let resp = client
		.post(url)
		.bearer_auth(token)
		.json(&serde_json::json!({}))
		.send()
		.await
		.map_err(|_| CommandError::HttpRequestFailed)?;

	if !resp.status().is_success() {
		return Err(classify_non_success("control", resp).await?);
	}

	resp.json::<ControlStatusDto>()
		.await
		.map_err(|_| CommandError::HttpRequestFailed)
}

pub async fn control_lock(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<ControlStatusDto, CommandError> {
	let base = control_base(ctx)?;
	let url = base
		.join("control/lock")
		.map_err(|_| CommandError::InvalidBaseUrl {
			url: ctx
				.control_api_base_url
				.clone()
				.unwrap_or_else(|| "<missing>".to_string()),
	})?;
	let token = control_bearer(ctx)?;

	let resp = client
		.post(url)
		.bearer_auth(token)
		.json(&serde_json::json!({ "yes": true }))
		.send()
		.await
		.map_err(|_| CommandError::HttpRequestFailed)?;

	if !resp.status().is_success() {
		return Err(classify_non_success("control", resp).await?);
	}

	resp.json::<ControlStatusDto>()
		.await
		.map_err(|_| CommandError::HttpRequestFailed)
}

pub async fn rgb_utxos_summary(
    client: &reqwest::Client,
    ctx: &NodeContext,
) -> Result<RgbUtxosSummaryResponse, CommandError> {
	main_get_json(client, ctx, "api/v1/rgb/utxos/summary").await
}


pub async fn rgb_onchain_invoice_create(
    client: &reqwest::Client,
    ctx: &NodeContext,
    req_body: RgbOnchainInvoiceCreateRequest,
) -> Result<RgbOnchainInvoiceResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/rgb/onchain/invoice/create", &req_body).await
}

pub async fn rgb_address_new(
    client: &reqwest::Client,
    ctx: &NodeContext,
) -> Result<WalletNewAddressResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/rgb/address/new", &serde_json::json!({})).await
}

pub async fn rgb_onchain_receive_archive(
    client: &reqwest::Client,
    ctx: &NodeContext,
    format: &str,
		payment_id: &str,
    archive: &[u8],
) -> Result<RgbOnchainReceiveResponse, CommandError> {
	main_post_bytes_json(
		client,
		ctx,
		&format!("api/v1/rgb/onchain/receive?format={format}&payment_id={payment_id}"),
		archive,
	)
	.await
}

pub async fn rgb_issuers_import(
    client: &reqwest::Client,
    ctx: &NodeContext,
    name: &str,
    format: &str,
    archive: &[u8],
) -> Result<Value, CommandError> {
    let base = parse_base_url(&ctx.main_api_base_url)?;
    let url = base
        .join(&format!(
            "api/v1/rgb/issuers/import?name={name}&format={format}"
        ))
        .map_err(|_| CommandError::InvalidBaseUrl {
            url: ctx.main_api_base_url.clone(),
        })?;

    let mut req = client
        .post(url)
        .header("Content-Type", "application/octet-stream")
        .body(archive.to_vec());
    if let Some(path) = ctx.main_api_token_file_path.as_deref() {
        let token = read_token_file(Path::new(path))?;
        req = req.bearer_auth(token);
    }

    let resp = req
        .send()
        .await
        .map_err(|_| CommandError::HttpRequestFailed)?;
    if !resp.status().is_success() {
        return Err(classify_non_success("main", resp).await?);
    }

    resp.json::<Value>()
        .await
        .map_err(|_| CommandError::HttpRequestFailed)
}

pub async fn rgb_issuers(
    client: &reqwest::Client,
    ctx: &NodeContext,
) -> Result<RgbIssuersResponse, CommandError> {
	main_get_json(client, ctx, "api/v1/rgb/issuers").await
}

pub async fn rgb_onchain_send(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: RgbOnchainSendRequest,
) -> Result<RgbOnchainSendResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/rgb/onchain/send", &req_body).await
}

pub async fn rgb_onchain_payments(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<RgbOnchainPaymentsResponse, CommandError> {
	main_get_json(client, ctx, "api/v1/rgb/onchain/payments").await
}


pub async fn rgb_descriptor(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, "api/v1/rgb/descriptor").await
}

pub async fn rgb_sign_message(
	client: &reqwest::Client,
	ctx: &NodeContext,
	body: RgbSignMessageRequest
) -> Result<RgbSignMessageResponse, CommandError> {
	main_post_json(client, ctx, "api/v1/rgb/sign_message", &body).await
}


pub async fn bolt11_rgb_ln_invoice_decode(
	client: &reqwest::Client,
	ctx: &NodeContext,
	req_body: Bolt11DecodeRequest,
) -> Result<Value, CommandError> {
	main_post_json(client, ctx, "api/v1/rgb/ln/invoice/decode", &req_body).await
}


pub async fn rgb_utxos(
    client: &reqwest::Client,
    ctx: &NodeContext,
		refresh: bool,
) -> Result<Value, CommandError> {
	let api = if refresh {
		"api/v1/rgb/utxos?refresh=true"
	} else {
		"api/v1/rgb/utxos"
	};
	main_get_json(client, ctx, api).await
}


pub async fn rgb_utxo_release(
    client: &reqwest::Client,
    ctx: &NodeContext,
		request: ldk_types::RgbUtxosReleaseRequest,
) -> Result<Value, CommandError> {
	main_post_json(client, ctx, "api/v1/rgb/utxos/release", &request).await
}


pub async fn wallet_l1_utxos(
    client: &reqwest::Client,
    ctx: &NodeContext,
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, "api/v1/wallet/utxos").await
}


#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct UtxoSweepRequestBody {
		pub input: UtxoSweepRequestInput,
		pub destination_address: String,
		pub fee_rate_sats_per_vb: f32
}

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
struct UtxoSweepRequestInput {
    pub outpoint: String,
}
pub async fn rgb_utxo_sweep(
    client: &reqwest::Client,
    ctx: &NodeContext,
		req: &UtxoSweepRequestBody
) -> Result<Value, CommandError> {
	main_post_json(client, ctx, "api/v1/rgb/utxos/sweep", req).await
}


#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct UtxoTopUpRequestBody {
		pub rgb_input: UtxoTopUpInput,
		pub l1_inputs: Vec<UtxoTopUpL1Input>,
		pub rgb_output: UtxoTopUpRgbOutput,
		pub change_address: String,
		pub fee_rate_sats_per_vb: f32,
}
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct UtxoTopUpInput {
		pub outpoint: String,
}
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct UtxoTopUpL1Input {
		pub outpoint: String,
}
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct UtxoTopUpRgbOutput {
		pub address: String,
		pub target_value_sats: String,
}

pub async fn rgb_utxo_top_up(
    client: &reqwest::Client,
    ctx: &NodeContext,
		req: &UtxoTopUpRequestBody
) -> Result<Value, CommandError> {
	main_post_json(client, ctx, "api/v1/rgb/utxos/top_up", req).await
}


#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct RgbUtxosFundRequestBody {
  inputs: Vec<RgbUtxosFundInputDto>,
  outputs: Vec<RgbUtxosFundOutputDto>,
  change_address: String,
  fee_rate_sats_per_vb: f32,
}
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
struct RgbUtxosFundInputDto {
  outpoint: String,
}
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
struct RgbUtxosFundOutputDto {
  address: String,
  value_sats: String,
}
pub async fn rgb_utxos_fund(
    client: &reqwest::Client,
    ctx: &NodeContext,
		req: &RgbUtxosFundRequestBody
) -> Result<Value, CommandError> {
	main_post_json(client, ctx, "api/v1/rgb/utxos/fund", req).await
}



pub async fn rgb_address_current(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<WalletNewAddressResponse, CommandError> {
	main_get_json(client, ctx, "api/v1/rgb/address/current").await
}



pub async fn wallet_address_current(
    client: &reqwest::Client,
    ctx: &NodeContext,
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, "api/v1/wallet/address/current").await
}

/// Estimate carrier amount of invoice for RGB assets
pub async fn rgb_ln_estimate_carrier(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<Value, CommandError> {
	main_post_json(client, ctx, "api/v1/rgb/ln/invoice/estimate_carrier", &serde_json::json!({})).await
}


pub async fn swap_offers(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_post_json_raw(client, ctx, "api/v1/swap/offers", request).await
}

pub async fn swap_execute(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_post_json_raw(client, ctx, "api/v1/swap/execute", request).await
}

pub async fn swap_accept(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_post_json_raw(client, ctx, "api/v1/swap/accept", request).await
}

pub async fn swap_decode(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_post_json_raw(client, ctx, "api/v1/swap/decode", request).await
}

pub async fn swap_list(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, "api/v1/swap/list").await
}

pub async fn swap_info(
	client: &reqwest::Client,
	ctx: &NodeContext,
	execution_id: String
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, &format!("api/v1/swap/{execution_id}")).await
}

pub async fn swap_delete(
	client: &reqwest::Client,
	ctx: &NodeContext,
	execution_id: String
) -> Result<Value, CommandError> {
	main_delete_json(client, ctx, &format!("api/v1/swap/{execution_id}")).await
}

pub async fn rgb_utxos_merge(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_post_json_raw(client, ctx, "api/v1/rgb/utxos/merge", request).await
}

pub async fn rgb_utxos_merge_status(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, "api/v1/rgb/utxos/merge/status").await
}

pub async fn rgb_utxos_reserve(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_post_json_raw(client, ctx, "api/v1/rgb/utxos/reserve", request).await
}

pub async fn rgb_utxos_release(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_post_json_raw(client, ctx, "api/v1/rgb/utxos/release", request).await
}

pub async fn wallet_send(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_post_json_raw(client, ctx, "api/v1/wallet/send", request).await
}

pub async fn wallet_send_all(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_post_json_raw(client, ctx, "api/v1/wallet/send_all", request).await
}


/// Currently used LSP
/// GET /lsps
pub async fn lsps1_lsps(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, "api/v1/lsps").await
}

/// Edit current LSP
/// POST /lsps
pub async fn lsps1_lsp_update(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_post_json_raw(client, ctx, "api/v1/lsps", request).await
}

/// Request a quote
/// GET /lsps1/info
pub async fn lsps1_info(
	client: &reqwest::Client,
	ctx: &NodeContext,
	pubkey: &str
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, &format!("api/v1/lsps1/info?lsp_node_id={pubkey}")).await
}

/// Buy BTC channel
/// POST /lsps1/order
pub async fn lsps1_order(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_post_json(client, ctx, "api/v1/lsps1/order", request).await
}

/// Buy RGB channel
/// POST /lsps1/rgb_order
pub async fn lsps1_rgb_order(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_post_json(client, ctx, "api/v1/lsps1/rgb_order", request).await
}

/// Customer Order information
/// GET /lsps1/order/{order_id}
pub async fn lsps1_order_detail(
	client: &reqwest::Client,
	ctx: &NodeContext,
	order_id: &str
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, &format!("api/v1/lsps1/order/{order_id}")).await
}

/// Customer LSP delete
/// DELETE /lsps/{pubkey}
pub async fn lsps1_lsp_delete(
	client: &reqwest::Client,
	ctx: &NodeContext,
	pubkey: &str
) -> Result<Value, CommandError> {
	main_delete_json(client, ctx, &format!("api/v1/lsps/{pubkey}")).await
}


/// LSP pricing information
/// GET /lsps1/pricing
pub async fn lsps1_pricing(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, "api/v1/lsps1/pricing").await
}

/// LSP pricing update
/// PUT /lsps1/pricing
pub async fn lsps1_pricing_update(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_put_json(client, ctx, "api/v1/lsps1/pricing", request).await
}

/// LSP side orders
/// GET /lsps1/orders
pub async fn lsps1_orders(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, "api/v1/lsps1/orders").await
}

/// LSP side order information
/// GET /lsps1/orders/{order_id}
pub async fn lsps1_orders_detail(
	client: &reqwest::Client,
	ctx: &NodeContext,
	order_id: &str
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, &format!("api/v1/lsps1/orders/{order_id}")).await
}

/// POST /lsps1/orders/{order_id}/cancel
pub async fn lsps1_orders_cancel(
	client: &reqwest::Client,
	ctx: &NodeContext,
	order_id: &str
) -> Result<Value, CommandError> {
	main_post_json(client, ctx, &format!("api/v1/lsps1/orders/{order_id}/cancel"), &json!({})).await
}


/// LSP side query channel settings
/// GET /lsps1/options
pub async fn lsps1_options(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, "api/v1/lsps1/options").await
}

/// LSP side update channel settings
/// PUT /lsps1/options
pub async fn lsps1_options_update(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_put_json(client, ctx, "api/v1/lsps1/options", request).await
}


/// POST /lsps2/quote
/// User requests a quote from LSPs
pub async fn lsps2_quote(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_post_json(client, ctx, "api/v1/lsps2/quote", request).await
}

/// POST /lsps2/invoice
/// User buy a jit channel from LSPs and receives an invoice
pub async fn lsps2_invoice(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_post_json(client, ctx, "api/v1/lsps2/invoice", request).await
}

/// POST /lsps2/rgb_quote
/// User requests a quote for RGB channels from LSPs
pub async fn lsps2_rgb_quote(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_post_json(client, ctx, "api/v1/lsps2/rgb_quote", request).await
}

/// POST /lsps2/rgb_invoice
/// User buys an RGB channel from LSPs and receives an invoice
pub async fn lsps2_rgb_invoice(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_post_json(client, ctx, "api/v1/lsps2/rgb_invoice", request).await
}

/// GET /lsps2/options
/// Query LSP side channel settings
pub async fn lsps2_options(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, "api/v1/lsps2/options").await
}

/// PUT /lsps2/options
/// Update LSP side channel settings
pub async fn lsps2_options_update(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_put_json(client, ctx, "api/v1/lsps2/options", request).await
}

/// GET /api/v1/lsps2/jit_channels
pub async fn lsps2_jit_channels(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, "api/v1/lsps2/jit_channels").await
}


/// RFQ buy

/// 1. POST /api/v1/rfq/buy/prepare
/// Prepare a buy request for RFQ
pub async fn rfq_buy_prepare(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_post_json(client, ctx, "api/v1/rfq/buy/prepare", request).await
}

/// 2. POST /api/v1/rfq/buy/{execution_id}/quote
/// Request a quote for the RFQ buy
pub async fn rfq_buy_quote(
	client: &reqwest::Client,
	ctx: &NodeContext,
	execution_id: &str
) -> Result<Value, CommandError> {
	main_post_json(
		client, ctx,
		&format!("api/v1/rfq/buy/{}/quote", execution_id),
		&serde_json::json!({ })
	).await
}

/// 3. GET /api/v1/rfq/executions/{id}
/// Poll market maker data
pub async fn rfq_execution(
	client: &reqwest::Client,
	ctx: &NodeContext,
	execution_id: &str
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, &format!("api/v1/rfq/executions/{}", execution_id)).await
}

/// 4. POST /api/v1/rfq/buy/{execution_id}/confirm
/// Confirm the RFQ buy with the provided details
pub async fn rfq_buy_confirm(
	client: &reqwest::Client,
	ctx: &NodeContext,
	execution_id: &str,
) -> Result<Value, CommandError> {
	main_post_json(client,
		ctx,
		&format!("api/v1/rfq/buy/{}/confirm", execution_id),
		&serde_json::json!({ })
	).await
}

/// 5. GET /api/v1/rfq/buy/{execution_id}/invoice
/// Get the invoice for a specific RFQ buy by its ID
pub async fn rfq_buy_invoice(
	client: &reqwest::Client,
	ctx: &NodeContext,
	execution_id: &str
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, &format!("api/v1/rfq/buy/{}/invoice", execution_id)).await
}


/// RFQ sell

/// 1. POST /api/v1/rfq/sell/prepare
/// Prepare a sell request for RFQ
pub async fn rfq_sell_prepare(
	client: &reqwest::Client,
	ctx: &NodeContext,
	request: &Value
) -> Result<Value, CommandError> {
	main_post_json(client, ctx, "api/v1/rfq/sell/prepare", request).await
}

/// 2. POST /api/v1/rfq/sell/{execution_id}/quote
/// Request a quote for the RFQ sell
pub async fn rfq_sell_quote(
	client: &reqwest::Client,
	ctx: &NodeContext,
	execution_id: &str,
) -> Result<Value, CommandError> {
	main_post_json(
		client,
		ctx,
		&format!("api/v1/rfq/sell/{}/quote", execution_id),
		&serde_json::json!({})
	).await
}

/// 3. GET /api/v1/rfq/executions/{id}
/// The same as buy process

/// 4. POST /api/v1/rfq/sell/{execution_id}/confirm
/// Confirm quotation
pub async fn rfq_sell_confirm(
	client: &reqwest::Client,
	ctx: &NodeContext,
	execution_id: &str,
) -> Result<Value, CommandError> {
	main_post_json(
		client,
		ctx,
		&format!("api/v1/rfq/sell/{}/confirm", execution_id),
		&serde_json::json!({})
	).await
}

/// 5. GET /api/v1/rfq/sell/{execution_id}/context
/// Get detailed billing data
pub async fn rfq_sell_context(
	client: &reqwest::Client,
	ctx: &NodeContext,
	execution_id: &str
) -> Result<Value, CommandError> {
	main_get_json(
		client,
		ctx,
		&format!("api/v1/rfq/sell/{}/context", execution_id)
	).await
}

/// 6. POST /api/v1/rfq/sell/{execution_id}/execute
/// Confirm payment
pub async fn rfq_sell_execute(
	client: &reqwest::Client,
	ctx: &NodeContext,
	execution_id: &str
) -> Result<Value, CommandError> {
	main_post_json(
		client,
		ctx,
		&format!("api/v1/rfq/sell/{}/execute", execution_id),
		&serde_json::json!({})
	).await
}

/// GET /api/v1/rfq/executions
/// RFQ order list
pub async fn rfq_executions(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, "api/v1/rfq/executions").await
}

/// POST /api/v1/rfq/executions/{execution_id}/cancel
/// Cancel an RFQ execution by its ID
pub async fn rfq_execution_cancel(
	client: &reqwest::Client,
	ctx: &NodeContext,
	execution_id: &str
) -> Result<Value, CommandError> {
	main_post_json(
		client,
		ctx,
		&format!("api/v1/rfq/executions/{}/cancel", execution_id),
		&serde_json::json!({})
	).await
}

/// GET /api/v1/rfq/maker/policy
/// Get the RFQ maker policy
pub async fn rfq_maker_policy(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, "api/v1/rfq/maker/policy").await
}

/// PUT /api/v1/rfq/maker/policy
/// Update the RFQ maker policy
pub async fn rfq_maker_policy_update(
	client: &reqwest::Client,
	ctx: &NodeContext,
	policy: &Value,
) -> Result<Value, CommandError> {
	main_put_json(client, ctx, "api/v1/rfq/maker/policy", policy).await
}

/// GET /lsps7/channels
/// Get the LSPS7 channels
pub async fn lsps7_channels(
	client: &reqwest::Client,
	ctx: &NodeContext,
	lsp_node_id: &str,
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, &format!("/api/v1/lsps7/channels?lsp_node_id={}", lsp_node_id)).await
}

/// POST /lsps7/order
/// Create a new LSPS7 order
pub async fn lsps7_order(
	client: &reqwest::Client,
	ctx: &NodeContext,
	order: &Value,
) -> Result<Value, CommandError> {
	main_post_json(client, ctx, "/api/v1/lsps7/order", order).await
}

/// GET /lsps7/order/{order_id}
/// Get an LSPS7 order by its ID
pub async fn lsps7_order_get(
	client: &reqwest::Client,
	ctx: &NodeContext,
	order_id: &str,
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, &format!("/api/v1/lsps7/order/{}", order_id)).await
}

/// GET /api/v1/lsps7/options
/// Get the LSPS7 options
pub async fn lsps7_options(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, "/api/v1/lsps7/options").await
}

/// PUT /api/v1/lsps7/options
/// Update the LSPS7 options
pub async fn lsps7_options_update(
	client: &reqwest::Client,
	ctx: &NodeContext,
	options: &Value,
) -> Result<Value, CommandError> {
	main_put_json(client, ctx, "/api/v1/lsps7/options", options).await
}

/// GET /lsps7/orders
/// Get the list of LSPS7 orders
pub async fn lsps7_orders(
	client: &reqwest::Client,
	ctx: &NodeContext,
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, "/api/v1/lsps7/orders").await
}

/// GET /lsps7/orders/{order_id}
/// LSP get an order by its ID
pub async fn lsps7_order_get_by_id(
	client: &reqwest::Client,
	ctx: &NodeContext,
	order_id: &str,
) -> Result<Value, CommandError> {
	main_get_json(client, ctx, &format!("/api/v1/lsps7/orders/{}", order_id)).await
}