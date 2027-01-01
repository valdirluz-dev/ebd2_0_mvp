package br.com.ebd2.badge.repository;

import java.util.UUID;

public interface BadgeAlunoProjection {

    UUID getId();

    String getNome();

    String getImagemCaminho();
}
