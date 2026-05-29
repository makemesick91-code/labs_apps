export type Role = "kepala" | "staf" | "kurir";

export type User = {
  id: number;
  name: string;
  email: string;
  role: Role;
};

export type DentalModelStatus =
  | "masuk"
  | "proses"
  | "selesai"
  | "siap_kirim"
  | "dikirim"
  | "terkirim";

export type DentalModel = {
  id: number;
  kode_pesanan: string;
  asal_klinik: string;
  nama_dokter: string;
  deskripsi_pekerjaan: string;
  status: DentalModelStatus;
  user_id: number;
  tanggal_masuk: string;
  target_selesai: string | null;
  created_at: string;
  updated_at: string;
  pencatat?: Pick<User, "id" | "name" | "role">;
  delivery?: Delivery | null;
};

export type DentalModelAudit = {
  id: number;
  dental_model_id: number;
  user_id: number | null;
  from_status: DentalModelStatus | null;
  to_status: DentalModelStatus;
  note: string | null;
  created_at: string;
  user?: Pick<User, "id" | "name" | "role"> | null;
};

export type Paginated<T> = {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
};

export type LoginResponse = {
  user: User;
  token: string;
};

export type InventoryItem = {
  id: number;
  nama_barang: string;
  stok_aktual: number;
  satuan: string | null;
  keterangan: string | null;
  created_at: string;
  updated_at: string;
};

export type DeliveryStatus = "siap_kirim" | "dalam_perjalanan" | "terkirim" | "gagal";

export type Delivery = {
  id: number;
  dental_model_id: number;
  kurir_id: number;
  nama_penerima: string | null;
  foto_bukti_path: string | null;
  ttd_bukti_path: string | null;
  foto_bukti_url: string | null;
  ttd_bukti_url: string | null;
  tanggal_kirim: string;
  tanggal_terima: string | null;
  status: DeliveryStatus;
  catatan: string | null;
  created_at: string;
  updated_at: string;
  dental_model?: Pick<DentalModel, "id" | "kode_pesanan" | "asal_klinik" | "nama_dokter" | "status"> & {
    deskripsi_pekerjaan?: string;
  };
  kurir?: Pick<User, "id" | "name">;
};
