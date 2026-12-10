package api

import (
	"net/http"
	"strings"
	"time"

	"github.com/soodia/tichi/backend/internal/httpx"
)

// optionalText trims and caps an optional signup field. It never rejects: a signup made offline is
// uploaded later, and refusing it over an optional field would lose the account.
func optionalText(v *string, max int) *string {
	if v == nil {
		return nil
	}
	s := strings.TrimSpace(*v)
	if r := []rune(s); len(r) > max {
		s = string(r[:max])
	}
	if s == "" {
		return nil
	}
	return &s
}

type adminUserDTO struct {
	Name       string    `json:"name"`
	Username   string    `json:"username"`
	SchoolName *string   `json:"school_name"`
	Phone      *string   `json:"phone"`
	JoinedAt   time.Time `json:"joined_at"`
}

type adminUsersDTO struct {
	Total   int            `json:"total"`
	Today   int            `json:"joined_today"`
	Week    int            `json:"joined_7d"`
	Month   int            `json:"joined_30d"`
	Active  int            `json:"active_7d"` // finished or played a lesson in the last 7 days
	Results []adminUserDTO `json:"results"`   // newest first, capped at 1000
}

func (s *Server) adminUsers(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store") // personal data: no CDN or browser cache
	out := adminUsersDTO{Results: []adminUserDTO{}}
	err := s.DB.QueryRow(r.Context(), `
		SELECT count(*),
		  count(*) FILTER (WHERE (joined_at AT TIME ZONE 'Asia/Tehran')::date = (now() AT TIME ZONE 'Asia/Tehran')::date),
		  count(*) FILTER (WHERE joined_at >= now() - interval '7 days'),
		  count(*) FILTER (WHERE joined_at >= now() - interval '30 days'),
		  count(*) FILTER (WHERE EXISTS (SELECT 1 FROM node_progress n WHERE n.user_id = p.id AND NOT n.is_deleted
		    AND n.last_played_at >= now() - interval '7 days'))
		FROM profiles p WHERE NOT is_deleted`).Scan(&out.Total, &out.Today, &out.Week, &out.Month, &out.Active)
	if err != nil {
		serverError(w, err)
		return
	}
	rows, err := s.DB.Query(r.Context(),
		`SELECT name, username, school_name, phone, joined_at FROM profiles WHERE NOT is_deleted ORDER BY joined_at DESC LIMIT 1000`)
	if err != nil {
		serverError(w, err)
		return
	}
	defer rows.Close()
	for rows.Next() {
		var u adminUserDTO
		if err := rows.Scan(&u.Name, &u.Username, &u.SchoolName, &u.Phone, &u.JoinedAt); err != nil {
			serverError(w, err)
			return
		}
		out.Results = append(out.Results, u)
	}
	if err := rows.Err(); err != nil {
		serverError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, out)
}
