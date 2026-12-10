package api

import (
	"encoding/json"
	"strings"
	"testing"
)

func TestSignupSchoolPhoneAndAdminUsers(t *testing.T) {
	_, h := newTestServer(t)
	if rec := call(t, h, "POST", "/api/v1/auth/register", map[string]any{"id": idA, "name": "A", "username": "with_info",
		"password_hash": hashFor("s", "a"), "school_name": "  Danesh  ", "phone": "09120000000"}, nil, nil); rec.Code != 201 {
		t.Fatalf("register with fields: %d %s", rec.Code, rec.Body)
	}
	register(t, h, idB, "without_info", hashFor("s", "b"))

	if rec := call(t, h, "GET", "/api/v1/admin/users", nil, nil, nil); rec.Code != 403 {
		t.Fatalf("no key: %d", rec.Code)
	}
	var got adminUsersDTO
	rec := call(t, h, "GET", "/api/v1/admin/users", nil, map[string]string{"X-Admin-Key": testAdminKey}, &got)
	if rec.Code != 200 || got.Total != 2 || got.Today != 2 || got.Week != 2 || got.Active != 0 || len(got.Results) != 2 {
		t.Fatalf("stats: %d %s", rec.Code, rec.Body)
	}
	if rec.Header().Get("Cache-Control") != "no-store" {
		t.Fatal("admin users must not be cached")
	}
	by := map[string]adminUserDTO{}
	for _, u := range got.Results {
		by[u.Username] = u
	}
	w := by["with_info"]
	if w.SchoolName == nil || *w.SchoolName != "Danesh" || w.Phone == nil || *w.Phone != "09120000000" || by["without_info"].Phone != nil {
		t.Fatalf("fields: %s", rec.Body)
	}

	// private: the public profile search must not leak them
	var public json.RawMessage
	call(t, h, "GET", "/api/v1/profiles?q=with_info", nil, nil, &public)
	if s := string(public); s == "" || strings.Contains(s, "09120000000") || strings.Contains(s, "Danesh") {
		t.Fatalf("public leak: %s", s)
	}
}
