use std::collections::BTreeMap;
use std::io::Read;
use std::sync::Arc;

use lopdf::encryption::crypt_filters::{Aes256CryptFilter, CryptFilter};
use lopdf::{Document, EncryptionState, EncryptionVersion, Object, Permissions, StringFormat, dictionary};
use serde::Deserialize;
use serde_json::json;

use crate::error::{Error, Result};
use crate::job::{Job, Reply};
use crate::pdf::{self, save};

#[derive(Deserialize)]
struct Options {
    print: bool,
    copy: bool,
    edit: bool,
}

pub fn run(job: &Job) -> Result<Reply> {
    let options: Options = job.options()?;
    let input = job.input()?;
    let password = job.secrets.new_password.as_str();
    if password.is_empty() {
        return Err(Error::invalid("Choose a password first"));
    }
    let mut pdf = pdf::open(input)?;
    save::tidy(&mut pdf.doc);
    let owner = match job.secrets.owner_password.as_str() {
        "" => hex(&random::<16>()?),
        chosen => chosen.to_owned(),
    };
    lock(&mut pdf.doc, password, &owner, permissions(&options))?;
    let bytes = save::write(&mut pdf.doc)?;
    let meta = json!({ "pages": pdf.pages.len(), "wasLocked": pdf.was_locked });
    Reply::file(&job.out_dir, format!("{}-protected.pdf", input.stem()), &bytes, meta)
}

fn permissions(options: &Options) -> Permissions {
    let mut allowed = Permissions::COPYABLE_FOR_ACCESSIBILITY;
    allowed.set(Permissions::PRINTABLE | Permissions::PRINTABLE_IN_HIGH_QUALITY, options.print);
    allowed.set(Permissions::COPYABLE, options.copy);
    let changes =
        Permissions::MODIFIABLE | Permissions::ANNOTABLE | Permissions::FILLABLE | Permissions::ASSEMBLABLE;
    allowed.set(changes, options.edit);
    allowed
}

fn lock(doc: &mut Document, password: &str, owner: &str, permissions: Permissions) -> Result<()> {
    let key = random::<32>()?;
    let filter: Arc<dyn CryptFilter> = Arc::new(Aes256CryptFilter);
    let version = EncryptionVersion::V5 {
        encrypt_metadata: true,
        crypt_filters: BTreeMap::from([(b"StdCF".to_vec(), filter)]),
        file_encryption_key: &key,
        stream_filter: b"StdCF".to_vec(),
        string_filter: b"StdCF".to_vec(),
        owner_password: owner,
        user_password: password,
        permissions,
    };
    let state = EncryptionState::try_from(version)
        .map_err(|_| Error::invalid("This password has signs that can't be used. Try letters and numbers."))?;
    let id = Object::String(random::<16>()?.to_vec(), StringFormat::Hexadecimal);
    doc.trailer.set("ID", vec![id.clone(), id]);
    // Readers older than PDF 2.0 look here to learn that this kind of lock is used.
    let level = dictionary! { "BaseVersion" => "1.7", "ExtensionLevel" => 8 };
    doc.catalog_mut()?.set("Extensions", dictionary! { "ADBE" => level });
    doc.version = "1.7".into();
    doc.encrypt(&state)?;
    Ok(())
}

fn random<const N: usize>() -> Result<[u8; N]> {
    let mut bytes = [0; N];
    std::fs::File::open("/dev/urandom")?.read_exact(&mut bytes)?;
    Ok(bytes)
}

fn hex(bytes: &[u8]) -> String {
    bytes.iter().map(|byte| format!("{byte:02x}")).collect()
}
