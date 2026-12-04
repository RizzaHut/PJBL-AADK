export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      baca_postingan: {
        Row: {
          pengguna_id: string
          postingan_id: string
          terakhir_dibaca_pada: string
        }
        Insert: {
          pengguna_id: string
          postingan_id: string
          terakhir_dibaca_pada?: string
        }
        Update: {
          pengguna_id?: string
          postingan_id?: string
          terakhir_dibaca_pada?: string
        }
        Relationships: [
          {
            foreignKeyName: "baca_postingan_pengguna_id_fkey"
            columns: ["pengguna_id"]
            isOneToOne: false
            referencedRelation: "pengguna"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "baca_postingan_postingan_id_fkey"
            columns: ["postingan_id"]
            isOneToOne: false
            referencedRelation: "postingan_forum"
            referencedColumns: ["id"]
          },
        ]
      }
      baca_tutorial: {
        Row: {
          pengguna_id: string
          terakhir_dibaca_pada: string
          tutorial_id: string
        }
        Insert: {
          pengguna_id: string
          terakhir_dibaca_pada?: string
          tutorial_id: string
        }
        Update: {
          pengguna_id?: string
          terakhir_dibaca_pada?: string
          tutorial_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "baca_tutorial_pengguna_id_fkey"
            columns: ["pengguna_id"]
            isOneToOne: false
            referencedRelation: "pengguna"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "baca_tutorial_tutorial_id_fkey"
            columns: ["tutorial_id"]
            isOneToOne: false
            referencedRelation: "tutorial"
            referencedColumns: ["id"]
          },
        ]
      }
      komentar_forum: {
        Row: {
          dibuat_pada: string
          diperbarui_pada: string
          id: string
          isi: string
          penulis_id: string
          postingan_id: string
        }
        Insert: {
          dibuat_pada?: string
          diperbarui_pada?: string
          id?: string
          isi: string
          penulis_id: string
          postingan_id: string
        }
        Update: {
          dibuat_pada?: string
          diperbarui_pada?: string
          id?: string
          isi?: string
          penulis_id?: string
          postingan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "komentar_forum_penulis_id_fkey"
            columns: ["penulis_id"]
            isOneToOne: false
            referencedRelation: "pengguna"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "komentar_forum_postingan_id_fkey"
            columns: ["postingan_id"]
            isOneToOne: false
            referencedRelation: "postingan_forum"
            referencedColumns: ["id"]
          },
        ]
      }
      komentar_tutorial: {
        Row: {
          dibuat_pada: string
          diperbarui_pada: string
          id: string
          isi: string
          penulis_id: string
          tutorial_id: string
        }
        Insert: {
          dibuat_pada?: string
          diperbarui_pada?: string
          id?: string
          isi: string
          penulis_id: string
          tutorial_id: string
        }
        Update: {
          dibuat_pada?: string
          diperbarui_pada?: string
          id?: string
          isi?: string
          penulis_id?: string
          tutorial_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "komentar_tutorial_penulis_id_fkey"
            columns: ["penulis_id"]
            isOneToOne: false
            referencedRelation: "pengguna"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "komentar_tutorial_tutorial_id_fkey"
            columns: ["tutorial_id"]
            isOneToOne: false
            referencedRelation: "tutorial"
            referencedColumns: ["id"]
          },
        ]
      }
      konsol: {
        Row: {
          deskripsi: string | null
          dibuat_pada: string
          id: string
          merek: Database["public"]["Enums"]["merek_konsol"]
          nama: string
          tahun_rilis: number
          tipe: Database["public"]["Enums"]["tipe_konsol"]
          url_gambar_kartu: string | null
          url_gambar_banner: string | null
        }
        Insert: {
          deskripsi?: string | null
          dibuat_pada?: string
          id?: string
          merek: Database["public"]["Enums"]["merek_konsol"]
          nama: string
          tahun_rilis: number
          tipe: Database["public"]["Enums"]["tipe_konsol"]
          url_gambar_kartu?: string | null
          url_gambar_banner?: string | null
        }
        Update: {
          deskripsi?: string | null
          dibuat_pada?: string
          id?: string
          merek?: Database["public"]["Enums"]["merek_konsol"]
          nama?: string
          tahun_rilis?: number
          tipe?: Database["public"]["Enums"]["tipe_konsol"]
          url_gambar_kartu?: string | null
          url_gambar_banner?: string | null
        }
        Relationships: []
      }
      langkah_tutorial: {
        Row: {
          deskripsi: string
          id: string
          judul: string
          nomor_langkah: number
          tutorial_id: string
          url_gambar: string | null | null
        }
        Insert: {
          deskripsi: string
          id?: string
          judul?: string
          nomor_langkah: number
          tutorial_id: string
          url_gambar?: string | null | null
        }
        Update: {
          deskripsi?: string
          id?: string
          judul?: string
          nomor_langkah?: number
          tutorial_id?: string
          url_gambar?: string | null | null
        }
        Relationships: [
          {
            foreignKeyName: "langkah_tutorial_tutorial_id_fkey"
            columns: ["tutorial_id"]
            isOneToOne: false
            referencedRelation: "tutorial"
            referencedColumns: ["id"]
          },
        ]
      }
      laporan: {
        Row: {
          alasan: string
          dibuat_pada: string
          cuplikan_konten: string | null
          ditinjau_oleh: string | null
          ditinjau_oleh_username: string | null
          ditinjau_pada: string | null
          id: string
          judul_konten: string | null
          konten_dibuat_pada: string | null
          pelapor_id: string | null
          pelapor_username: string | null
          status: Database["public"]["Enums"]["status_laporan"]
          target_id: string
          target_type: Database["public"]["Enums"]["target_laporan"]
          terlapor_id: string | null
          terlapor_username: string | null
        }
        Insert: {
          alasan: string
          dibuat_pada?: string
          cuplikan_konten?: string | null
          ditinjau_oleh?: string | null
          ditinjau_oleh_username?: string | null
          ditinjau_pada?: string | null
          id?: string
          judul_konten?: string | null
          konten_dibuat_pada?: string | null
          pelapor_id?: string | null
          pelapor_username?: string | null
          status?: Database["public"]["Enums"]["status_laporan"]
          target_id: string
          target_type: Database["public"]["Enums"]["target_laporan"]
          terlapor_id?: string | null
          terlapor_username?: string | null
        }
        Update: {
          alasan?: string
          dibuat_pada?: string
          cuplikan_konten?: string | null
          ditinjau_oleh?: string | null
          ditinjau_oleh_username?: string | null
          ditinjau_pada?: string | null
          id?: string
          judul_konten?: string | null
          konten_dibuat_pada?: string | null
          pelapor_id?: string | null
          pelapor_username?: string | null
          status?: Database["public"]["Enums"]["status_laporan"]
          target_id?: string
          target_type?: Database["public"]["Enums"]["target_laporan"]
          terlapor_id?: string | null
          terlapor_username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "laporan_ditinjau_oleh_fkey"
            columns: ["ditinjau_oleh"]
            isOneToOne: false
            referencedRelation: "staf"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "laporan_pelapor_id_fkey"
            columns: ["pelapor_id"]
            isOneToOne: false
            referencedRelation: "pengguna"
            referencedColumns: ["id"]
          },
        ]
      }
      model_konsol: {
        Row: {
          id: string
          kode_model: string | null
          konektivitas: string[] | null
          konsol_id: string
          media_penyimpanan: string | null
          nama: string
          opsi_warna: string[] | null
          performa: string | null
          tahun_rilis: number
          url_gambar_banner: string | null
          urutan: number
        }
        Insert: {
          id?: string
          kode_model?: string | null
          konektivitas?: string[] | null
          konsol_id: string
          media_penyimpanan?: string | null
          nama: string
          opsi_warna?: string[] | null
          performa?: string | null
          tahun_rilis: number
          url_gambar_banner?: string | null
          urutan?: number
        }
        Update: {
          id?: string
          kode_model?: string | null
          konektivitas?: string[] | null
          konsol_id?: string
          media_penyimpanan?: string | null
          nama?: string
          opsi_warna?: string[] | null
          performa?: string | null
          tahun_rilis?: number
          url_gambar_banner?: string | null
          urutan?: number
        }
        Relationships: [
          {
            foreignKeyName: "model_konsol_konsol_id_fkey"
            columns: ["konsol_id"]
            isOneToOne: false
            referencedRelation: "konsol"
            referencedColumns: ["id"]
          },
        ]
      }
      pengajuan_teknisi: {
        Row: {
          alasan_penolakan: string | null
          cooldown_sampai: string | null
          diajukan_pada: string
          ditinjau_oleh: string | null
          ditinjau_oleh_username: string | null
          ditinjau_pada: string | null
          id: string
          jenis_bukti: string
          pengguna_id: string
          status: Database["public"]["Enums"]["status_pengajuan"]
          url_bukti: string
        }
        Insert: {
          alasan_penolakan?: string | null
          cooldown_sampai?: string | null
          diajukan_pada?: string
          ditinjau_oleh?: string | null
          ditinjau_oleh_username?: string | null
          ditinjau_pada?: string | null
          id?: string
          jenis_bukti?: string
          pengguna_id: string
          status?: Database["public"]["Enums"]["status_pengajuan"]
          url_bukti: string
        }
        Update: {
          alasan_penolakan?: string | null
          cooldown_sampai?: string | null
          diajukan_pada?: string
          ditinjau_oleh?: string | null
          ditinjau_oleh_username?: string | null
          ditinjau_pada?: string | null
          id?: string
          jenis_bukti?: string
          pengguna_id?: string
          status?: Database["public"]["Enums"]["status_pengajuan"]
          url_bukti?: string
        }
        Relationships: [
          {
            foreignKeyName: "pengajuan_teknisi_ditinjau_oleh_fkey"
            columns: ["ditinjau_oleh"]
            isOneToOne: false
            referencedRelation: "staf"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pengajuan_teknisi_pengguna_id_fkey"
            columns: ["pengguna_id"]
            isOneToOne: false
            referencedRelation: "pengguna"
            referencedColumns: ["id"]
          },
        ]
      }
      pengguna: {
        Row: {
          dibuat_pada: string
          diperbarui_pada: string
          email: string
          id: string
          jenis_kelamin: Database["public"]["Enums"]["jenis_kelamin"]
          peran: Database["public"]["Enums"]["peran_pengguna"]
          pfp_url: string | null
          tanggal_lahir: string | null
          terakhir_aktif_pada: string | null
          username: string
        }
        Insert: {
          dibuat_pada?: string
          diperbarui_pada?: string
          email: string
          id: string
          jenis_kelamin: Database["public"]["Enums"]["jenis_kelamin"]
          peran?: Database["public"]["Enums"]["peran_pengguna"]
          pfp_url?: string | null
          tanggal_lahir?: string | null
          terakhir_aktif_pada?: string | null
          username: string
        }
        Update: {
          dibuat_pada?: string
          diperbarui_pada?: string
          email?: string
          id?: string
          jenis_kelamin?: Database["public"]["Enums"]["jenis_kelamin"]
          peran?: Database["public"]["Enums"]["peran_pengguna"]
          pfp_url?: string | null
          tanggal_lahir?: string | null
          terakhir_aktif_pada?: string | null
          username?: string
        }
        Relationships: []
      }
      peringatan: {
        Row: {
          alasan: string
          dibuat_pada: string
          id: string
          laporan_id: string | null
          penerima_email: string | null
          penerima_username: string | null
          pengguna_id: string | null
          staf_id: string | null
          staf_username: string | null
        }
        Insert: {
          alasan: string
          dibuat_pada?: string
          id?: string
          laporan_id?: string | null
          penerima_email?: string | null
          penerima_username?: string | null
          pengguna_id?: string | null
          staf_id?: string | null
          staf_username?: string | null
        }
        Update: {
          alasan?: string
          dibuat_pada?: string
          id?: string
          laporan_id?: string | null
          penerima_email?: string | null
          penerima_username?: string | null
          pengguna_id?: string | null
          staf_id?: string | null
          staf_username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "peringatan_laporan_id_fkey"
            columns: ["laporan_id"]
            isOneToOne: false
            referencedRelation: "laporan"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "peringatan_pengguna_id_fkey"
            columns: ["pengguna_id"]
            isOneToOne: false
            referencedRelation: "pengguna"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "peringatan_staf_id_fkey"
            columns: ["staf_id"]
            isOneToOne: false
            referencedRelation: "staf"
            referencedColumns: ["id"]
          },
        ]
      }
      postingan_forum: {
        Row: {
          dibuat_pada: string
          diperbarui_pada: string
          deskripsi_gambar: string[]
          gambar: string[]
          id: string
          isi: string
          judul: string
          penulis_id: string
          topik: Database["public"]["Enums"]["tag_topik"]
        }
        Insert: {
          dibuat_pada?: string
          diperbarui_pada?: string
          deskripsi_gambar?: string[]
          gambar?: string[]
          id?: string
          isi: string
          judul: string
          penulis_id: string
          topik: Database["public"]["Enums"]["tag_topik"]
        }
        Update: {
          dibuat_pada?: string
          diperbarui_pada?: string
          deskripsi_gambar?: string[]
          gambar?: string[]
          id?: string
          isi?: string
          judul?: string
          penulis_id?: string
          topik?: Database["public"]["Enums"]["tag_topik"]
        }
        Relationships: [
          {
            foreignKeyName: "postingan_forum_penulis_id_fkey"
            columns: ["penulis_id"]
            isOneToOne: false
            referencedRelation: "pengguna"
            referencedColumns: ["id"]
          },
        ]
      }
      staf: {
        Row: {
          dibuat_pada: string
          diperbarui_pada: string
          email: string
          id: string
          pfp_url: string | null
          peran: Database["public"]["Enums"]["peran_staf"]
          username: string
        }
        Insert: {
          dibuat_pada?: string
          diperbarui_pada?: string
          email: string
          id: string
          pfp_url?: string | null
          peran: Database["public"]["Enums"]["peran_staf"]
          username: string
        }
        Update: {
          dibuat_pada?: string
          diperbarui_pada?: string
          email?: string
          id?: string
          pfp_url?: string | null
          peran?: Database["public"]["Enums"]["peran_staf"]
          username?: string
        }
        Relationships: []
      }
      suka_postingan: {
        Row: {
          dibuat_pada: string
          pengguna_id: string
          postingan_id: string
        }
        Insert: {
          dibuat_pada?: string
          pengguna_id: string
          postingan_id: string
        }
        Update: {
          dibuat_pada?: string
          pengguna_id?: string
          postingan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "suka_postingan_pengguna_id_fkey"
            columns: ["pengguna_id"]
            isOneToOne: false
            referencedRelation: "pengguna"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suka_postingan_postingan_id_fkey"
            columns: ["postingan_id"]
            isOneToOne: false
            referencedRelation: "postingan_forum"
            referencedColumns: ["id"]
          },
        ]
      }
      tutorial: {
        Row: {
          dibuat_pada: string
          diperbarui_pada: string
          estimasi_waktu: Database["public"]["Enums"]["estimasi_waktu"]
          id: string
          item: string[]
          judul: string
          konsol_id: string
          konten_peringatan: string | null
          penulis_id: string
          tingkat_kesulitan: Database["public"]["Enums"]["tingkat_kesulitan"]
        }
        Insert: {
          dibuat_pada?: string
          diperbarui_pada?: string
          estimasi_waktu: Database["public"]["Enums"]["estimasi_waktu"]
          id?: string
          item?: string[]
          judul: string
          konsol_id: string
          konten_peringatan?: string | null
          penulis_id: string
          tingkat_kesulitan: Database["public"]["Enums"]["tingkat_kesulitan"]
        }
        Update: {
          dibuat_pada?: string
          diperbarui_pada?: string
          estimasi_waktu?: Database["public"]["Enums"]["estimasi_waktu"]
          id?: string
          item?: string[]
          judul?: string
          konsol_id?: string
          konten_peringatan?: string | null
          penulis_id?: string
          tingkat_kesulitan?: Database["public"]["Enums"]["tingkat_kesulitan"]
        }
        Relationships: [
          {
            foreignKeyName: "tutorial_konsol_id_fkey"
            columns: ["konsol_id"]
            isOneToOne: false
            referencedRelation: "konsol"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tutorial_penulis_id_fkey"
            columns: ["penulis_id"]
            isOneToOne: false
            referencedRelation: "pengguna"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      konsol_dengan_jumlah: {
        Row: {
          dibuat_pada: string
          deskripsi: string | null
          id: string
          jumlah_model: number
          jumlah_tutorial: number
          merek: Database["public"]["Enums"]["merek_konsol"]
          nama: string
          tahun_rilis: number
          tipe: Database["public"]["Enums"]["tipe_konsol"]
          url_gambar_kartu: string | null
        }
        Relationships: []
      }
      antrean_laporan: {
        Row: {
          cuplikan_konten: string
          ditinjau_oleh_username: string | null
          ditinjau_pada: string | null
          judul_konten: string
          kunci: string
          konten_dibuat_pada: string
          jumlah_pelapor: number
          jenis_label: string
          pelapor: Json
          pelapor_teks: string
          pertama_dilaporkan_pada: string
          status: Database["public"]["Enums"]["status_laporan"]
          target_id: string
          target_type: Database["public"]["Enums"]["target_laporan"]
          terakhir_dilaporkan_pada: string
          terlapor_id: string | null
          terlapor_username: string | null
        }
        Relationships: []
      }
      peringatan_dashboard: {
        Row: {
          alasan: string
          dibuat_pada: string
          cuplikan_konten: string | null
          id: string
          jenis_konten: Database["public"]["Enums"]["target_laporan"] | null
          laporan_id: string | null
          laporan_kunci: string | null
          laporan_label: string
          penerima_email: string
          penerima_username: string
          pengguna_id: string | null
          staf_id: string | null
          staf_username: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      daftar_postingan_forum: {
        Args: {
          p_hanya_gambar?: boolean
          p_limit?: number
          p_offset?: number
          p_post_ids?: string[] | null
          p_q?: string | null
          p_topik?: string | null
          p_urut?: string
        }
        Returns: {
          dibuat_pada: string
          deskripsi_gambar: string[]
          disukai_oleh_saya: boolean
          gambar: string[]
          id: string
          isi: string
          jumlah_komentar: number
          jumlah_pembaca: number
          jumlah_suka: number
          judul: string
          penulis_foto: string | null
          penulis_id: string
          penulis_nama: string
          topik: Database["public"]["Enums"]["tag_topik"]
          total_count: number
        }[]
      }
      adalah_staf: { Args: never; Returns: boolean }
      ajukan_teknisi: {
        Args: { p_jenis_bukti: string; p_url_bukti: string }
        Returns: string
      }
      buat_laporan: {
        Args: {
          p_alasan: string
          p_target: Database["public"]["Enums"]["target_laporan"]
          p_target_id: string
        }
        Returns: string
      }
      cabut_moderator: { Args: { p_id: string }; Returns: string }
      daftar_pengguna_staf: {
        Args: never
        Returns: Database["public"]["Tables"]["pengguna"]["Row"][]
      }
      peringatan_saya: {
        Args: never
        Returns: {
          alasan: string
          dibuat_pada: string
          cuplikan_konten: string | null
          id: string
          jenis_konten: Database["public"]["Enums"]["target_laporan"] | null
        }[]
      }
      profil_saya: {
        Args: never
        Returns: Database["public"]["Tables"]["pengguna"]["Row"][]
      }
      rangkuman_pengguna_admin: {
        Args: never
        Returns: {
          anggota: number
          teknisi: number
        }[]
      }
      peran_pengguna_ini: {
        Args: never
        Returns: Database["public"]["Enums"]["peran_pengguna"]
      }
      peran_staf_ini: {
        Args: never
        Returns: Database["public"]["Enums"]["peran_staf"]
      }
      setujui_pengajuan: { Args: { p_id: string }; Returns: undefined }
      simpan_tutorial: {
        Args: {
          p_alat: string[]
          p_id: string | null
          p_judul: string
          p_konsol_id: string
          p_langkah: Json
          p_peringatan: string | null
          p_tingkat: Database["public"]["Enums"]["tingkat_kesulitan"]
          p_waktu: Database["public"]["Enums"]["estimasi_waktu"]
        }
        Returns: string
      }
      tangani_laporan: {
        Args: {
          p_alasan_peringatan?: string | null
          p_hapus: boolean
          p_target: Database["public"]["Enums"]["target_laporan"]
          p_target_id: string
        }
        Returns: undefined
      }
      tolak_pengajuan: {
        Args: { p_alasan: string; p_id: string }
        Returns: undefined
      }
      ubah_peran_pengguna: {
        Args: {
          p_id: string
          p_peran: Database["public"]["Enums"]["peran_pengguna"]
        }
        Returns: undefined
      }
    }
    Enums: {
      estimasi_waktu:
        | "15_menit"
        | "30_menit"
        | "1_jam"
        | "2_jam"
        | "lebih_2_jam"
      jenis_kelamin: "laki_laki" | "perempuan"
      merek_konsol: "Nintendo" | "Playstation" | "Xbox"
      peran_pengguna: "anggota" | "teknisi"
      peran_staf: "moderator" | "super_admin"
      status_laporan: "pending" | "reviewed" | "dismissed"
      status_pengajuan: "pending" | "approved" | "rejected"
      tag_topik:
        | "Hardware & Technical"
        | "Software & System"
        | "Server & Network"
        | "Accessories & Controller"
        | "Storage & Memory"
        | "Maintenance & Care"
        | "Service & Spare Part"
        | "General"
      target_laporan: "postingan_forum" | "komentar_tutorial" | "komentar_forum" | "tutorial"
      tingkat_kesulitan: "mudah" | "sedang" | "sulit"
      tipe_konsol: "home_console" | "hybrid_console" | "handheld_console"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      estimasi_waktu: ["15_menit", "30_menit", "1_jam", "2_jam", "lebih_2_jam"],
      jenis_kelamin: ["laki_laki", "perempuan"],
      merek_konsol: ["Nintendo", "Playstation", "Xbox"],
      peran_pengguna: ["anggota", "teknisi"],
      peran_staf: ["moderator", "super_admin"],
      status_laporan: ["pending", "reviewed", "dismissed"],
      status_pengajuan: ["pending", "approved", "rejected"],
      tag_topik: [
        "Hardware & Technical",
        "Software & System",
        "Server & Network",
        "Accessories & Controller",
        "Storage & Memory",
        "Maintenance & Care",
        "Service & Spare Part",
        "General",
      ],
      target_laporan: [
        "postingan_forum",
        "komentar_tutorial",
        "komentar_forum",
        "tutorial",
      ],
      tingkat_kesulitan: ["mudah", "sedang", "sulit"],
      tipe_konsol: ["home_console", "hybrid_console", "handheld_console"],
    },
  },
} as const
