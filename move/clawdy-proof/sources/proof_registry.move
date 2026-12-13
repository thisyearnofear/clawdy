/// Minimal Clawdy agent-proof notarization primitive.
///
/// The chain stores only a compact hash anchor. Full checkpoints, replay
/// evidence, and disclosure boundaries live in the Walrus proof-pack bytes.
module clawdy_proof::proof_registry {
    use sui::event;
    use std::string::String;

    const EInvalidDigestLength: u64 = 0;
    const EEmptyBlobId: u64 = 1;
    const EEmptySchemaVersion: u64 = 2;

    /// Immutable evidence anchor. `artifact_sha256` and `checkpoint_sha256`
    /// are raw 32-byte SHA-256 digests, not hex text.
    public struct AgentProof has key, store {
        id: UID,
        artifact_sha256: vector<u8>,
        checkpoint_sha256: vector<u8>,
        weights_hash: String,
        walrus_blob_id: String,
        schema_version: String,
        publisher: address,
        created_at_ms: u64,
    }

    /// Index-friendly copy of the anchor. The object is the authority; the
    /// event exists so explorers and indexers can follow publication cheaply.
    public struct ProofAnchored has copy, drop {
        proof_id: ID,
        artifact_sha256: vector<u8>,
        checkpoint_sha256: vector<u8>,
        weights_hash: String,
        walrus_blob_id: String,
        schema_version: String,
        publisher: address,
        created_at_ms: u64,
    }

    /// Anchor one already-published proof pack. This module intentionally has
    /// no scoring, badge, payment, ownership, or leaderboard semantics.
    public fun anchor_proof(
        artifact_sha256: vector<u8>,
        checkpoint_sha256: vector<u8>,
        weights_hash: String,
        walrus_blob_id: String,
        schema_version: String,
        created_at_ms: u64,
        ctx: &mut TxContext
    ) {
        assert!(vector::length(&artifact_sha256) == 32, EInvalidDigestLength);
        assert!(vector::length(&checkpoint_sha256) == 32, EInvalidDigestLength);
        assert!(!walrus_blob_id.is_empty(), EEmptyBlobId);
        assert!(!schema_version.is_empty(), EEmptySchemaVersion);

        let publisher = tx_context::sender(ctx);
        let proof = AgentProof {
            id: object::new(ctx),
            artifact_sha256,
            checkpoint_sha256,
            weights_hash,
            walrus_blob_id,
            schema_version,
            publisher,
            created_at_ms,
        };
        let proof_id = object::id(&proof);

        event::emit(ProofAnchored {
            proof_id,
            artifact_sha256: proof.artifact_sha256,
            checkpoint_sha256: proof.checkpoint_sha256,
            weights_hash: proof.weights_hash,
            walrus_blob_id: proof.walrus_blob_id,
            schema_version: proof.schema_version,
            publisher,
            created_at_ms,
        });

        transfer::freeze_object(proof);
    }
}
