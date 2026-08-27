import { useState, useEffect } from "react";
import type {User} from "../types/auth"

export default function useUser() {
    const [user, setUser] = useState<User | null>(null);

    useEffect(() => {
        const userJson = localStorage.getItem("user")
        setUser(JSON.parse(userJson) as User)
    }, []);
    
    return user
}