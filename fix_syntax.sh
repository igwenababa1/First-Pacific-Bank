# Remove the faulty end of AdminDashboard.tsx
head -n 8143 components/AdminDashboard.tsx > temp.tsx
# Close out the map and tags
cat << 'ENDFIX' >> temp.tsx
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};
ENDFIX
mv temp.tsx components/AdminDashboard.tsx
npx tsc --noEmit
